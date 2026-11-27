"""
Reproducible Quantitative Evaluation Suite for Chanakya Research Commons (F1 - F9).
Runs deterministic IR, Entity Resolution, Recommender, Anomaly/Trend Detection,
and DuckDB Star-Schema OLAP evaluations against annotated ground-truth and baselines.
"""

import copy
import json
import math
import os
import time
from collections import defaultdict
from typing import Any, Dict, List, Set, Tuple

from app.config import settings
from app.infrastructure.database.repository import db
from ml.search.hybrid_search import HybridSearchEngine
from ml.graph_analysis.citation_rank import resolve_and_merge_duplicates, _normalize_doi
from ml.recommendations.recommender import RecommenderEngine
from ml.anomaly_detection.trend_detector import TrendAndSpamDetector
from warehouse.duckdb.warehouse_engine import warehouse


def _precision_at_k(ranked: List[str], relevant: Set[str], k: int) -> float:
    if k <= 0:
        return 0.0
    top_k = ranked[:k]
    hits = sum(1 for doc_id in top_k if doc_id in relevant)
    return hits / k


def _recall_at_k(ranked: List[str], relevant: Set[str], k: int) -> float:
    if not relevant:
        return 0.0
    top_k = set(ranked[:k])
    return len(top_k & relevant) / len(relevant)


def _reciprocal_rank(ranked: List[str], relevant: Set[str]) -> float:
    for idx, doc_id in enumerate(ranked, start=1):
        if doc_id in relevant:
            return 1.0 / idx
    return 0.0


def _ndcg_at_k(ranked: List[str], relevant: Set[str], k: int) -> float:
    top_k = ranked[:k]
    dcg = sum((1.0 / math.log2(i + 2)) for i, doc_id in enumerate(top_k) if doc_id in relevant)
    ideal_hits = min(k, len(relevant))
    idcg = sum(1.0 / math.log2(i + 2) for i in range(ideal_hits))
    return (dcg / idcg) if idcg > 0 else 0.0


def _combine_ranked_ids(res: Dict[str, Any]) -> List[str]:
    merged: List[Tuple[float, str]] = []
    seen = set()
    for bucket_name in ("university_library", "external_papers"):
        for item in res.get("results", {}).get(bucket_name, []):
            pid = item.get("id")
            if pid and pid not in seen:
                seen.add(pid)
                merged.append((float(item.get("score", 0.0)), pid))
    merged.sort(key=lambda x: x[0], reverse=True)
    return [pid for _, pid in merged]


def evaluate_search(benchmark: Dict[str, Any]):
    engine = HybridSearchEngine(db)
    queries = benchmark.get("search_queries", [])

    report = {}
    for mode in ("keyword", "hybrid"):
        p5_list, p10_list, mrr_list, ndcg10_list, latencies = [], [], [], [], []
        for q in queries:
            t0 = time.perf_counter()
            res = engine.search_unified(q["query"], mode=mode)
            dt_ms = (time.perf_counter() - t0) * 1000.0
            ranked = _combine_ranked_ids(res)
            rel = set(q.get("relevant", []))

            p5_list.append(_precision_at_k(ranked, rel, 5))
            p10_list.append(_precision_at_k(ranked, rel, 10))
            mrr_list.append(_reciprocal_rank(ranked, rel))
            ndcg10_list.append(_ndcg_at_k(ranked, rel, 10))
            latencies.append(dt_ms)

        n = max(1, len(queries))
        report[mode] = {
            "precision_at_5": round(sum(p5_list) / n, 4),
            "precision_at_10": round(sum(p10_list) / n, 4),
            "mrr": round(sum(mrr_list) / n, 4),
            "ndcg_at_10": round(sum(ndcg10_list) / n, 4),
            "mean_latency_ms": round(sum(latencies) / n, 2),
        }
    return report


def evaluate_deduplication(benchmark: Dict[str, Any]):
    dup_bench = benchmark.get("duplicate_benchmark", {})
    records = dup_bench.get("records", [])
    true_pairs = {tuple(sorted(pair)) for pair in dup_bench.get("true_duplicate_pairs", [])}

    # Baseline: Exact Normalized DOI matching only
    doi_groups = defaultdict(list)
    for r in records:
        nd = _normalize_doi(r.get("doi"))
        if nd:
            doi_groups[nd].append(r["id"])
    baseline_pairs: Set[Tuple[str, str]] = set()
    for ids in doi_groups.values():
        if len(ids) >= 2:
            for i in range(len(ids)):
                for j in range(i + 1, len(ids)):
                    baseline_pairs.add(tuple(sorted([ids[i], ids[j]])))

    # Proposed: MinHash + LSH (16x4) + Shingle Verification
    _, lsh_pairs_list = resolve_and_merge_duplicates(records, jaccard_threshold=0.80)
    lsh_pairs = {tuple(sorted(p)) for p in lsh_pairs_list}

    def _prf(pred: Set[Tuple[str, str]], gold: Set[Tuple[str, str]]) -> Dict[str, Any]:
        tp = len(pred & gold)
        fp = len(pred - gold)
        fn = len(gold - pred)
        prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0
        return {
            "tp": tp,
            "fp": fp,
            "fn": fn,
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1": round(f1, 4),
        }

    return {
        "ground_truth_pairs": len(true_pairs),
        "exact_doi_baseline": _prf(baseline_pairs, true_pairs),
        "minhash_lsh_system": _prf(lsh_pairs, true_pairs),
    }


def evaluate_recommender(benchmark: Dict[str, Any]):
    holdouts = benchmark.get("recommendation_holdouts", [])
    # Precompute global popularity ranking baseline
    pop_sorted = sorted(
        db.papers.values(),
        key=lambda p: (int(p.get("saved_by_count", 0) or 0), int(p.get("citation_count", 0) or 0)),
        reverse=True,
    )
    pop_ids = [p["id"] for p in pop_sorted]

    pop_p5, pop_r5, pop_ndcg5 = [], [], []
    cf_p5, cf_r5, cf_ndcg5 = [], [], []

    for h in holdouts:
        uid = h["user_id"]
        holdout_set = set(h["holdout_paper_ids"])
        train_set = set(h["train_paper_ids"])

        # Clone lightweight in-memory db view excluding holdouts from user's saves
        temp_db = copy.copy(db)
        temp_db.saves = {
            k: v
            for k, v in db.saves.items()
            if not (v.get("user_id") == uid and v.get("paper_id") in holdout_set)
        }

        rec_engine = RecommenderEngine(temp_db)
        recs = rec_engine.recommend_papers(uid, limit=10)
        cf_ranked = [r["paper"]["id"] for r in recs]

        pop_ranked = [pid for pid in pop_ids if pid not in train_set][:10]

        pop_p5.append(_precision_at_k(pop_ranked, holdout_set, 5))
        pop_r5.append(_recall_at_k(pop_ranked, holdout_set, 5))
        pop_ndcg5.append(_ndcg_at_k(pop_ranked, holdout_set, 5))

        cf_p5.append(_precision_at_k(cf_ranked, holdout_set, 5))
        cf_r5.append(_recall_at_k(cf_ranked, holdout_set, 5))
        cf_ndcg5.append(_ndcg_at_k(cf_ranked, holdout_set, 5))

    n = max(1, len(holdouts))

    # Measure Association Rule mining (support/confidence/lift) over top actually-saved anchor papers
    from collections import Counter
    save_counts = Counter(s.get("paper_id") for s in db.saves.values() if s.get("paper_id"))
    top_saved_ids = [pid for pid, _ in save_counts.most_common(10)]
    full_rec = RecommenderEngine(db)
    lifts: List[float] = []
    confs: List[float] = []
    for pid in top_saved_ids:
        rules = full_rec.get_also_saved(pid, limit=5)
        for r in rules:
            if r.get("rule_type") in ("association_rule", "co-save-association"):
                lifts.append(float(r.get("lift_score", 1.0)))
                confs.append(float(r.get("confidence_score", 0.0)))

    return {
        "evaluated_users": len(holdouts),
        "popularity_baseline": {
            "precision_at_5": round(sum(pop_p5) / n, 4),
            "recall_at_5": round(sum(pop_r5) / n, 4),
            "ndcg_at_5": round(sum(pop_ndcg5) / n, 4),
        },
        "hybrid_cf_recommender": {
            "precision_at_5": round(sum(cf_p5) / n, 4),
            "recall_at_5": round(sum(cf_r5) / n, 4),
            "ndcg_at_5": round(sum(cf_ndcg5) / n, 4),
        },
        "association_rules": {
            "rules_evaluated": len(lifts),
            "mean_lift": round(sum(lifts) / max(1, len(lifts)), 3),
            "mean_confidence": round(sum(confs) / max(1, len(confs)), 3),
        },
    }


def evaluate_anomalies_and_trends(benchmark: Dict[str, Any]):
    ab = benchmark.get("anomaly_and_trend_benchmark", {})
    eval_posts = {p["id"]: p for p in ab.get("posts", [])}
    true_spam = set(ab.get("true_spam_actors", []))
    true_benign = set(ab.get("true_benign_actors", []))
    true_spikes = set(ab.get("true_spike_topics", []))

    temp_db = copy.copy(db)
    temp_db.posts = eval_posts
    temp_db.moderation_flags = []

    det = TrendAndSpamDetector(temp_db)
    flags = det.get_moderation_flags()
    flagged_actors = {
        f.get("actor_id")
        for f in flags
        if f.get("type") in ("SPAM_BURST", "SPAM_KEYWORD")
    }

    relevant_flagged = flagged_actors & (true_spam | true_benign)
    tp = len(flagged_actors & true_spam)
    fp = len(relevant_flagged - true_spam)
    fn = len(true_spam - flagged_actors)
    spam_p = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    spam_r = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    spam_f1 = (2 * spam_p * spam_r / (spam_p + spam_r)) if (spam_p + spam_r) > 0 else 0.0

    trends = det.get_trending_topics(limit=10, window_days=30)
    pred_spikes = {t["topic"] for t in trends if t.get("is_spike")}
    t_tp = len(pred_spikes & true_spikes)
    t_fp = len(pred_spikes - true_spikes)
    t_fn = len(true_spikes - pred_spikes)
    t_p = t_tp / (t_tp + t_fp) if (t_tp + t_fp) > 0 else 0.0
    t_r = t_tp / (t_tp + t_fn) if (t_tp + t_fn) > 0 else 0.0
    t_f1 = (2 * t_p * t_r / (t_p + t_r)) if (t_p + t_r) > 0 else 0.0

    return {
        "spam_detection": {
            "tp": tp,
            "fp": fp,
            "fn": fn,
            "precision": round(spam_p, 4),
            "recall": round(spam_r, 4),
            "f1": round(spam_f1, 4),
        },
        "trend_spike_detection": {
            "predicted_spikes": sorted(pred_spikes),
            "true_spikes": sorted(true_spikes),
            "precision": round(t_p, 4),
            "recall": round(t_r, 4),
            "f1": round(t_f1, 4),
        },
    }


def evaluate_warehouse():
    t0 = time.perf_counter()
    depts = warehouse.get_department_rankings()
    dt_dept = (time.perf_counter() - t0) * 1000.0

    t1 = time.perf_counter()
    l2 = warehouse.get_analytics_drilldown(department_id="dept-cse")
    l3 = warehouse.get_analytics_drilldown(department_id="dept-cse", topic_name="Retrieval-Augmented Generation")
    dt_olap = (time.perf_counter() - t1) * 1000.0

    t2 = time.perf_counter()
    csv_out = warehouse.export_analytics_csv()
    dt_csv = (time.perf_counter() - t2) * 1000.0

    silver_path = os.path.join(settings.SILVER_DIR, "papers_silver.parquet")
    bronze_files = os.listdir(settings.BRONZE_DIR) if os.path.exists(settings.BRONZE_DIR) else []
    gold_files = os.listdir(settings.GOLD_DIR) if os.path.exists(settings.GOLD_DIR) else []

    return {
        "star_join_department_rows": len(depts),
        "star_join_matched_names": all(d.get("department_name") != d.get("department_id") for d in depts),
        "olap_l2_topics_dept_cse": len(l2.get("items", [])),
        "olap_l3_members_rag": len(l3.get("items", [])),
        "dept_query_ms": round(dt_dept, 2),
        "olap_drilldown_ms": round(dt_olap, 2),
        "csv_export_bytes": len(csv_out.encode("utf-8")),
        "csv_export_ms": round(dt_csv, 2),
        "bronze_artifacts": len(bronze_files),
        "silver_parquet_exists": os.path.exists(silver_path),
        "gold_parquet_files": len(gold_files),
    }


def main():
    bench_path = os.path.join(settings.DATA_DIR, "ground_truth", "evaluation_benchmark.json")
    with open(bench_path, "r", encoding="utf-8") as f:
        benchmark = json.load(f)

    results = {
        "search": evaluate_search(benchmark),
        "deduplication": evaluate_deduplication(benchmark),
        "recommender": evaluate_recommender(benchmark),
        "anomalies_and_trends": evaluate_anomalies_and_trends(benchmark),
        "warehouse": evaluate_warehouse(),
    }

    print("\n" + "=" * 72)
    print("CHANAKYA RESEARCH COMMONS - QUANTITATIVE EVALUATION SUMMARY")
    print("=" * 72)

    s = results["search"]
    print("\n[F5 Hybrid Search vs Keyword Baseline] (10 Ground-Truth Queries)")
    print(f"  Keyword Baseline : P@5={s['keyword']['precision_at_5']:.3f} | P@10={s['keyword']['precision_at_10']:.3f} | MRR={s['keyword']['mrr']:.3f} | nDCG@10={s['keyword']['ndcg_at_10']:.3f} | {s['keyword']['mean_latency_ms']:.1f}ms")
    print(f"  Hybrid Search v2 : P@5={s['hybrid']['precision_at_5']:.3f} | P@10={s['hybrid']['precision_at_10']:.3f} | MRR={s['hybrid']['mrr']:.3f} | nDCG@10={s['hybrid']['ndcg_at_10']:.3f} | {s['hybrid']['mean_latency_ms']:.1f}ms")

    d = results["deduplication"]
    print(f"\n[F5 Entity Resolution / Deduplication] ({d['ground_truth_pairs']} True Pairs + Distractors)")
    print(f"  Exact DOI Only   : P={d['exact_doi_baseline']['precision']:.3f} | R={d['exact_doi_baseline']['recall']:.3f} | F1={d['exact_doi_baseline']['f1']:.3f}")
    print(f"  MinHash + LSH    : P={d['minhash_lsh_system']['precision']:.3f} | R={d['minhash_lsh_system']['recall']:.3f} | F1={d['minhash_lsh_system']['f1']:.3f}")

    r = results["recommender"]
    print(f"\n[F6 Collaborative Filtering & Association Rules] ({r['evaluated_users']} User Holdouts)")
    print(f"  Popularity Base  : P@5={r['popularity_baseline']['precision_at_5']:.3f} | R@5={r['popularity_baseline']['recall_at_5']:.3f} | nDCG@5={r['popularity_baseline']['ndcg_at_5']:.3f}")
    print(f"  Hybrid CF Engine : P@5={r['hybrid_cf_recommender']['precision_at_5']:.3f} | R@5={r['hybrid_cf_recommender']['recall_at_5']:.3f} | nDCG@5={r['hybrid_cf_recommender']['ndcg_at_5']:.3f}")
    print(f"  Association Rules: Rules={r['association_rules']['rules_evaluated']} | Mean Lift={r['association_rules']['mean_lift']:.3f} | Mean Conf={r['association_rules']['mean_confidence']:.3f}")

    a = results["anomalies_and_trends"]
    print("\n[F7 Trend Spike & Spam Anomaly Detection]")
    print(f"  Spam Detector    : P={a['spam_detection']['precision']:.3f} | R={a['spam_detection']['recall']:.3f} | F1={a['spam_detection']['f1']:.3f} (TP={a['spam_detection']['tp']}, FP={a['spam_detection']['fp']}, FN={a['spam_detection']['fn']})")
    print(f"  Trend Spikes     : P={a['trend_spike_detection']['precision']:.3f} | R={a['trend_spike_detection']['recall']:.3f} | F1={a['trend_spike_detection']['f1']:.3f}")

    w = results["warehouse"]
    print("\n[F9 DuckDB Lakehouse & Star Schema OLAP]")
    print(f"  Star Join Rows={w['star_join_department_rows']} (Matched Dim Names={w['star_join_matched_names']}) | Latency={w['dept_query_ms']:.2f}ms")
    print(f"  OLAP Drill-Down L2={w['olap_l2_topics_dept_cse']} topics, L3={w['olap_l3_members_rag']} members | Latency={w['olap_drilldown_ms']:.2f}ms")
    print(f"  Lakehouse Assets : Bronze={w['bronze_artifacts']} raw files | Silver Parquet={w['silver_parquet_exists']} | Gold Parquet={w['gold_parquet_files']} tables | CSV={w['csv_export_bytes']}B ({w['csv_export_ms']:.2f}ms)")
    print("=" * 72)

    out_summary = os.path.join(settings.DATA_DIR, "ground_truth", "latest_eval_results.json")
    with open(out_summary, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)


if __name__ == "__main__":
    main()
