"""
Deterministic Data Seeding & Lakehouse Rebuild Script for Chanakya Research Commons.
Populates:
  1. Realistic department-aligned saves (db.saves) & co-save clusters for F6 CF & Association Rules
  2. Clean multi-department academic discussions (db.posts), follow graph (db.follows), & search history
  3. Bronze raw external snapshots (arXiv + OpenAlex + catalog snapshot) -> Silver Parquet (MinHash + quality)
  4. Fresh DuckDB Star Schema (conformed dept-* keys + 60-day realistic sliding-window events) -> Gold Parquet
  5. Annotated evaluation benchmark at backend/data/ground_truth/evaluation_benchmark.json
"""

import json
import os
import random
import re
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from app.config import settings
from app.infrastructure.database.repository import OperationalDatabase
from pipelines.ingestion.scholarly_fetcher import (
    fetch_arxiv_papers,
    fetch_openalex_papers,
    _save_bronze_raw,
)
from pipelines.silver.transform_silver import clean_and_promote_to_silver


RNG = random.Random(42)

DEPT_ID_MAP = {
    "Computer Science": "dept-cse",
    "AI": "dept-cse",
    "Bioinformatics": "dept-bio",
    "Biotechnology": "dept-bio",
    "Biosciences": "dept-bio",
    "Indian Knowledge": "dept-iks",
    "Sanskrit": "dept-iks",
    "Management": "dept-mgmt",
    "Economics": "dept-mgmt",
    "Law": "dept-hss",
    "Public Policy": "dept-hss",
    "Arts": "dept-arts",
    "Physics": "dept-cse",
    "Mathematics": "dept-cse",
}

CURATED_TOPICS = [
    ("Retrieval-Augmented Generation", 1.0, 2.8),   # Strong upward surge (Z > 2, is_spike=True)
    ("Vedic Epistemology & NLP", 1.0, 2.3),         # Strong surge (Z > 2, is_spike=True)
    ("CRISPR-Cas9 Therapeutics", 1.0, 1.9),         # Surge (Z > 2, is_spike=True)
    ("Graph Neural Networks", 1.0, 1.15),           # Rising / Active
    ("Post-Quantum Cryptography", 1.0, 0.72),       # Active / Steady (accounting for save boost)
    ("Public Health Governance", 1.0, 0.62),        # Steady
    ("Sustainable Urban Modeling", 1.0, 0.45),      # Flat / cooling baseline (Z < 1.8)
    ("Quantum Machine Learning", 1.0, 0.68),        # Steady
]


def _resolve_dept_id(dept_str: str) -> str:
    d = dept_str or ""
    for key, val in DEPT_ID_MAP.items():
        if key.lower() in d.lower():
            return val
    return "dept-cse"


def _paper_text(p: Dict[str, Any]) -> str:
    return f"{p.get('title', '')} {p.get('abstract', '')} {' '.join(p.get('keywords') or [])}".lower()


def _seed_posts(db: OperationalDatabase):
    """Replace repetitive pytest dummy posts with realistic multi-department faculty/student discussions."""
    cleaned_posts = {}
    for pid, post in db.posts.items():
        title = (post.get("title") or "").strip()
        if title == "Empirical Convergence in Graph Neural Networks" and not post.get("author_id"):
            continue
        cleaned_posts[pid] = post

    now = datetime.now(timezone.utc)
    seed_discussions = [
        {
            "id": "post-disc-rag-01",
            "title": "Evaluating Citation Grounding in Multilingual Retrieval-Augmented Generation",
            "content": "Our CSE lab benchmarked BGE-style sparse-dense retrieval over 500 university preprints. Adding citation PageRank priors reduced ungrounded claim rates by 31%.",
            "author_id": "usr-researcher-krishna",
            "authorName": "Krishna Prasad M",
            "authorRole": "researcher",
            "authorDept": "Computer Science & Engineering",
            "school": "School of Engineering",
            "contentType": "project_update",
            "tags": ["Retrieval-Augmented Generation", "Graph Neural Networks", "NLP"],
            "upvotes": 24,
            "days_ago": 2,
        },
        {
            "id": "post-disc-bio-02",
            "title": "Structural Helicase Benchmarks & Iron Homeostasis Transcriptomics Call",
            "content": "Looking for 2 MSc/PhD collaborators from Biosciences and CSE to extend structural alignment workflows on Mycobacterium stress regulons.",
            "author_id": "usr-faculty-subramanya",
            "authorName": "Prof. H. S. Subramanya",
            "authorRole": "faculty",
            "authorDept": "School of Biosciences",
            "school": "School of Biosciences",
            "contentType": "collaboration",
            "tags": ["CRISPR-Cas9 Therapeutics", "Structural Biology", "Bioinformatics"],
            "upvotes": 31,
            "days_ago": 4,
        },
        {
            "id": "post-disc-iks-03",
            "title": "Nyaya-Vaisheshika Knowledge Graphs for Auditable AI Reasoning",
            "content": "Shared our annotated ontology schemas mapping Paninian Karaka relations onto modern RDF/OWL triples for low-resource Indic NLP pipelines.",
            "author_id": "usr-researcher-arjun",
            "authorName": "Arjun Nair",
            "authorRole": "researcher",
            "authorDept": "Indian Knowledge Systems",
            "school": "School of Arts, Humanities and Social Sciences",
            "contentType": "publication",
            "tags": ["Vedic Epistemology & NLP", "Sanskrit Knowledge Graphs"],
            "upvotes": 19,
            "days_ago": 6,
        },
        {
            "id": "post-disc-pqc-04",
            "title": "Latency Profiling of ML-KEM Post-Quantum Handshakes on Embedded Campus Gateways",
            "content": "Preliminary lattice-based cryptography measurements show under 1.8ms overhead on edge nodes when batching session keys.",
            "author_id": "usr-student-aarav",
            "authorName": "Aarav Sharma",
            "authorRole": "student",
            "authorDept": "Computer Science & Engineering",
            "school": "School of Engineering",
            "contentType": "discussion",
            "tags": ["Post-Quantum Cryptography", "Security"],
            "upvotes": 14,
            "days_ago": 8,
        },
        {
            "id": "post-disc-mgmt-05",
            "title": "Rural Agro-Econometric Panel Dataset & Sustainable Water Policy Brief",
            "content": "Released cleaned district-level irrigation yield series (2018-2025) alongside Stata/Python replication scripts for seminar review.",
            "author_id": "usr-student-ananya",
            "authorName": "Ananya Iyer",
            "authorRole": "student",
            "authorDept": "Management & Economics",
            "school": "School of Management Sciences",
            "contentType": "project_update",
            "tags": ["Sustainable Urban Modeling", "Public Health Governance"],
            "upvotes": 16,
            "days_ago": 11,
        },
        {
            "id": "post-disc-fac-06",
            "title": "Interdisciplinary Seminar: Differential Privacy Meets Federated Healthcare Models",
            "content": "Next Thursday 4 PM at Academic Block B. We will review privacy budgeting bounds for cross-hospital GWAS federation.",
            "author_id": "usr-faculty-shobana",
            "authorName": "Dr. Shobana Nair",
            "authorRole": "faculty",
            "authorDept": "Computer Science & Engineering",
            "school": "School of Engineering",
            "contentType": "event",
            "tags": ["Federated Learning", "Public Health Governance", "Differential Privacy"],
            "upvotes": 28,
            "days_ago": 5,
        },
        {
            "id": "post-disc-qml-07",
            "title": "Barren Plateau Mitigation Using Symplectic Ansatz Initialization",
            "content": "Summary notes from reading group on variational quantum circuits and kernel bandwidth selection for small-sample molecular datasets.",
            "author_id": "usr-student-student",
            "authorName": "Chanakya Scholar Student",
            "authorRole": "student",
            "authorDept": "Computer Science & Engineering",
            "school": "School of Engineering",
            "contentType": "discussion",
            "tags": ["Quantum Machine Learning", "Graph Neural Networks"],
            "upvotes": 11,
            "days_ago": 14,
        },
    ]

    for d in seed_discussions:
        ts = (now - timedelta(days=d["days_ago"])).isoformat()
        cleaned_posts[d["id"]] = {
            "id": d["id"],
            "title": d["title"],
            "content": d["content"],
            "author": {
                "id": d["author_id"],
                "name": d["authorName"],
                "role": d["authorRole"],
                "department": d["authorDept"],
            },
            "author_id": d["author_id"],
            "authorName": d["authorName"],
            "authorRole": d["authorRole"],
            "authorDept": d["authorDept"],
            "authorAvatar": "",
            "school": d["school"],
            "contentType": d["contentType"],
            "tags": d["tags"],
            "upvotes": d["upvotes"],
            "upvoted_by": [],
            "comments_count": 0,
            "comments": [],
            "created_at": ts,
            "createdAt": ts,
            "verification_status": "VERIFIED_CAMPUS",
        }
    db.posts = cleaned_posts


def _seed_saves_and_follows(db: OperationalDatabase) -> Dict[str, List[str]]:
    """Seed ~300 coherent, cluster-aligned user->paper saves & mentor follow edges."""
    papers_list = list(db.papers.values())
    paper_texts = {p["id"]: _paper_text(p) for p in papers_list}

    # Build topic buckets from existing 514 papers
    topic_buckets: Dict[str, List[str]] = defaultdict(list)
    bucket_keywords = {
        "ai_gnn_rag": ["graph neural", "retrieval", "transformer", "language model", "federated", "machine learning", "privacy", "quantum"],
        "bio": ["helicase", "crispr", "mycobacterium", "protein", "genomic", "structural", "bioinform", "cancer", "dna"],
        "iks": ["sanskrit", "vedic", "nyaya", "epistemology", "panini", "ontology", "philosoph", "indic"],
        "policy_econ": ["governance", "public health", "urban", "ranking", "agro", "econom", "climate", "policy"],
        "physics_math": ["quantum", "partition", "topolog", "cryptograph", "commutant", "defect"],
    }

    for p in papers_list:
        pid = p["id"]
        if pid == "paper-dup-001b":
            continue  # let canonical dup-001a receive saves cleanly
        txt = paper_texts[pid]
        matched = False
        for bname, kws in bucket_keywords.items():
            if any(k in txt for k in kws):
                topic_buckets[bname].append(pid)
                matched = True
        if not matched:
            topic_buckets["ai_gnn_rag"].append(pid)

    # Ensure deterministic core anchors for strong co-save association rules (lift > 1.5)
    for bname in topic_buckets:
        topic_buckets[bname].sort()

    def _pick_cluster_for_user(prof: Dict[str, Any]) -> str:
        interests = " ".join(prof.get("research_interests") or []).lower()
        dept = (prof.get("department") or "").lower()
        combo = f"{dept} {interests}"
        if any(k in combo for k in ["bio", "life", "crispr", "genom", "health", "micro"]):
            return "bio"
        if any(k in combo for k in ["sanskrit", "vedic", "indian knowledge", "humanities", "arts", "ontology"]):
            return "iks"
        if any(k in combo for k in ["manage", "econ", "policy", "law", "urban", "agro"]):
            return "policy_econ"
        if any(k in combo for k in ["quantum", "math", "physics", "crypt"]):
            return "physics_math"
        return "ai_gnn_rag"

    user_saves: Dict[str, List[str]] = defaultdict(list)
    db.saves = {}
    paper_save_counts: Dict[str, int] = defaultdict(int)
    now = datetime.now(timezone.utc)

    sorted_uids = sorted(db.users.keys())
    for idx, uid in enumerate(sorted_uids):
        prof = db.profiles.get(uid, {})
        cluster = _pick_cluster_for_user(prof)
        pool = topic_buckets.get(cluster) or [p["id"] for p in papers_list]
        if len(pool) < 12:
            pool = pool + topic_buckets["ai_gnn_rag"][:15]

        # Focus saves on top 18 anchor papers of each cluster so Co-Save rules & Jaccard CF overlap strongly!
        anchor_slice = pool[: min(18, len(pool))]
        n_saves = 7 if not uid.startswith("usr-synth-") else 5
        chosen = list(anchor_slice[:3])  # guaranteed shared core within cluster
        rem = [pid for pid in anchor_slice[3:] if pid not in chosen]
        if len(rem) >= (n_saves - len(chosen)):
            chosen.extend(RNG.sample(rem, n_saves - len(chosen)))
        else:
            chosen.extend(rem)

        for offset, pid in enumerate(chosen):
            save_key = f"{uid}_{pid}"
            db.saves[save_key] = {
                "user_id": uid,
                "paper_id": pid,
                "saved_at": (now - timedelta(days=(idx + offset) % 28)).isoformat(),
                "notes": "Key institutional reference for literature review." if offset == 0 else "",
            }
            user_saves[uid].append(pid)
            paper_save_counts[pid] += 1

    # Sync saved_by_count on all papers cleanly
    for pid, p in db.papers.items():
        base_interest = 2 if pid.startswith("pub-") else 0
        p["saved_by_count"] = max(int(paper_save_counts.get(pid, 0)), base_interest + int(paper_save_counts.get(pid, 0)))

    # Populate follows: students/researchers follow curated faculty & peer mentors
    faculty_ids = [uid for uid, u in db.users.items() if u.get("role") in ("faculty", "researcher")]
    for uid in sorted_uids:
        if faculty_ids:
            targets = [f for f in faculty_ids if f != uid]
            k = min(3, len(targets))
            db.follows[uid] = set(RNG.sample(targets, k))

    # Populate realistic recent search history queries
    queries = [
        ("Retrieval-Augmented Generation", 3),
        ("Vedic Epistemology Sanskrit Ontology", 5),
        ("CRISPR-Cas9 Therapeutics", 4),
        ("Graph Neural Networks", 7),
        ("Post-Quantum Cryptography", 10),
        ("Helicase Mycobacterium Tuberculosis", 12),
        ("Public Health Governance India", 15),
        ("Differential Privacy Federated Learning", 19),
    ]
    db.search_history = []
    for q_text, d_ago in queries:
        db.search_history.append({
            "user_id": "usr-student-aarav",
            "query": q_text,
            "mode": "hybrid",
            "timestamp": (now - timedelta(days=d_ago)).isoformat(),
        })

    return user_saves


def _rebuild_bronze_silver(db: OperationalDatabase):
    """Archive Bronze raw payloads (including real external fetches if online) & build Silver Parquet."""
    print("[Lakehouse] Saving Bronze raw catalog snapshot...")
    raw_snapshot = json.dumps(list(db.papers.values())[:50], indent=2, default=str)
    _save_bronze_raw("catalog_snapshot", "seed_v2", raw_snapshot)

    try:
        arxiv_live = fetch_arxiv_papers("graph neural networks", max_results=2)
        openalex_live = fetch_openalex_papers("quantum machine learning", per_page=2)
        print(f"[Lakehouse] Live Bronze fetch count -> arXiv: {len(arxiv_live)}, OpenAlex: {len(openalex_live)}")
    except Exception as e:
        print(f"[Lakehouse] Live Bronze fetch skipped/offline: {e}")

    print("[Lakehouse] Promoting cleaned & deduplicated records to Silver Parquet...")
    silver_res = clean_and_promote_to_silver(list(db.papers.values()))
    print(
        f"[Lakehouse] Silver complete: raw={silver_res['raw_count']}, "
        f"silver={silver_res['silver_count']}, merged={silver_res['merged_duplicates']}, "
        f"parquet={silver_res['silver_parquet']}"
    )


def _rebuild_gold_warehouse(db: OperationalDatabase):
    """Recreate fresh DuckDB Star Schema with aligned dept-* keys and realistic 60-day history."""
    for suffix in ("", ".wal", ".tmp"):
        p = f"{settings.DUCKDB_PATH}{suffix}"
        if os.path.exists(p):
            os.remove(p)

    # Import after deleting stale DB file so fresh schema & dims initialize cleanly
    from warehouse.duckdb.warehouse_engine import WarehouseEngine

    wh = WarehouseEngine(db_path=settings.DUCKDB_PATH)
    wh.sync_from_repository(db)

    now = datetime.now(timezone.utc)
    user_list = [
        (uid, _resolve_dept_id(db.profiles.get(uid, {}).get("department", "Computer Science")))
        for uid in sorted(db.users.keys())
    ]
    paper_ids = list(db.papers.keys())

    # Insert 2,400 realistic events distributed across days -60..-1 so prior window vs current 30d window
    # creates realistic positive growth & Z-score spikes rather than 0-baseline infinity!
    rows = []
    event_counter = 1
    for topic_name, base_mult, recent_mult in CURATED_TOPICS:
        # Baseline window: days -60 to -31
        n_base = int(95 * base_mult)
        for i in range(n_base):
            uid, dept_id = user_list[(i * 7 + event_counter) % len(user_list)]
            pid = paper_ids[(i * 11 + event_counter) % len(paper_ids)]
            days_ago = 31 + (i * 29) // max(1, n_base)
            ts = now - timedelta(days=days_ago, hours=i % 20)
            rows.append((
                f"evt-hist-{event_counter:05d}",
                uid,
                dept_id,
                pid,
                topic_name,
                ["paper_save", "search", "post_created"][i % 3],
                ts.replace(tzinfo=None),
                1,
            ))
            event_counter += 1

        # Current window: days -30 to -1
        n_curr = int(95 * recent_mult)
        for i in range(n_curr):
            uid, dept_id = user_list[(i * 5 + event_counter) % len(user_list)]
            pid = paper_ids[(i * 13 + event_counter) % len(paper_ids)]
            days_ago = 1 + (i * 29) // max(1, n_curr)
            ts = now - timedelta(days=days_ago, hours=i % 20)
            rows.append((
                f"evt-curr-{event_counter:05d}",
                uid,
                dept_id,
                pid,
                topic_name,
                ["paper_save", "paper_save", "search", "post_created"][i % 4],
                ts.replace(tzinfo=None),
                1,
            ))
            event_counter += 1

    # Also record actual db.saves as recent paper_save events
    for idx, (sk, srec) in enumerate(db.saves.items()):
        uid = srec.get("user_id")
        pid = srec.get("paper_id")
        prof = db.profiles.get(uid, {})
        dept_id = _resolve_dept_id(prof.get("department", "Computer Science"))
        topic = CURATED_TOPICS[idx % len(CURATED_TOPICS)][0]
        rows.append((
            f"evt-save-{idx:05d}",
            uid,
            dept_id,
            pid,
            topic,
            "paper_save",
            (now - timedelta(days=idx % 20)).replace(tzinfo=None),
            2,
        ))

    wh.conn.execute("DELETE FROM fact_research_activity;")
    wh.conn.executemany(
        "INSERT OR IGNORE INTO fact_research_activity VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        rows,
    )
    wh.export_lakehouse_parquet()
    dept_check = wh.get_department_rankings()
    trends_check = wh.get_sliding_window_topic_trends(window_days=30)
    print(f"[Warehouse] Populated {len(rows)} events. Dept rows={len(dept_check)}, Sliding topics={len(trends_check)}")
    for d in dept_check[:3]:
        print("  Dept sample:", d)
    for t in trends_check[:4]:
        print("  Trend sample:", t)


def _write_evaluation_benchmark(db: OperationalDatabase, user_saves: Dict[str, List[str]]):
    """Create comprehensive ground truth dataset for objective IR/ML/Analytics evaluation."""
    ground_truth_dir = os.path.join(settings.DATA_DIR, "ground_truth")
    os.makedirs(ground_truth_dir, exist_ok=True)
    out_path = os.path.join(ground_truth_dir, "evaluation_benchmark.json")

    papers = list(db.papers.values())

    def _find_relevant(terms: List[str], limit: int = 8) -> List[str]:
        hits = []
        for p in papers:
            txt = _paper_text(p)
            score = sum(1 for t in terms if t in txt)
            if score > 0:
                hits.append((score, int(p.get("citation_count", 0) or 0), p["id"]))
        hits.sort(reverse=True)
        return [pid for _, _, pid in hits[:limit]]

    search_queries = [
        {"id": "q-helicase", "query": "crystal structure DNA helicase PcrA", "relevant": ["pub-subramanya-nature-1996", "pub-subramanya-cell-1999"]},
        {"id": "q-tb-iron", "query": "Mycobacterium tuberculosis iron stress", "relevant": ["pub-kurthkoti-mbio-2017"] + _find_relevant(["mycobacterium", "tuberculosis", "iron"], 4)},
        {"id": "q-rankings", "query": "global university rankings sticky objects", "relevant": ["pub-singai-compedu-2022"] + _find_relevant(["university", "ranking", "governance"], 4)},
        {"id": "q-tdl", "query": "defect partition function commutant pairs", "relevant": ["pub-jatkar-mpla-2022"]},
        {"id": "q-sanskrit-syn", "query": "sanskrit ontology conceptual graph", "relevant": _find_relevant(["sanskrit", "vedic", "ontology"], 8)},
        {"id": "q-rag", "query": "retrieval augmented generation llm grounding", "relevant": _find_relevant(["retrieval", "augmented", "llm"], 8)},
        {"id": "q-privacy-syn", "query": "federated privacy biomedical hospitals", "relevant": _find_relevant(["federated", "privacy", "differential"], 8)},
        {"id": "q-crispr", "query": "crispr gene editing therapeutics", "relevant": _find_relevant(["crispr", "genomic", "gene"], 8)},
        {"id": "q-quantum", "query": "quantum machine learning kernel classification", "relevant": _find_relevant(["quantum", "kernel"], 8)},
        {"id": "q-urban", "query": "sustainable urban modeling climate", "relevant": _find_relevant(["urban", "sustainable", "climate"], 8)},
    ]

    # Deduplicate relevant lists preserving order
    for q in search_queries:
        seen = []
        for pid in q["relevant"]:
            if pid in db.papers and pid not in seen:
                seen.append(pid)
        q["relevant"] = seen

    # Planted duplicate resolution benchmark (isolated corpus testing MinHash+LSH vs Exact-DOI-only)
    duplicate_records = []
    true_duplicate_pairs = []

    base_samples = [
        ("dup-bench-01", "Crystal structure of a DExH box DNA helicase", "10.1038/384379a0", "arXiv", "", "arXiv Preprint: crystal structure DExH helicase"),
        ("dup-bench-02", "Ontological Mapping of Ancient Sanskrit Texts Using Modern Transformers", "", "arXiv", "10.1145/3601234", "Transformer ontology alignment for Sanskrit corpora"),
        ("dup-bench-03", "Quantum Kernel Methods for High-Dimensional Genomic Classification", "10.48550/arXiv.2501.00412", "arXiv", "10.1109/TNNLS.2025.00412", "Quantum kernels applied to genomic sequences"),
        ("dup-bench-04", "Privacy-Preserving Federated Graph Neural Networks for Clinical Records", "", "arXiv", "10.1016/j.jbi.2025.104512", "Federated GNN architecture with differential privacy"),
        ("dup-bench-05", "Post-Quantum Lattice Key Encapsulation on Low-Power IoT Nodes", "10.48550/arXiv.2411.09123", "arXiv", "10.1109/TC.2025.09123", "Efficient ML-KEM hardware benchmarks"),
        ("dup-bench-06", "CRISPR-Cas9 Off-Target Prediction via Attention Convolutions", "", "arXiv", "10.1093/nar/gkaf018", "Sequence attention predictor for Cas9 cleavage"),
        ("dup-bench-07", "Retrieval-Augmented Generation with Citation PageRank Filtering", "", "arXiv", "10.18653/v1/2025.acl-long.44", "Citation authority re-ranking for RAG"),
        ("dup-bench-08", "Rural Agro-Econometric Yield Modeling under Monsoon Variability", "", "OpenAlex", "10.1016/j.agsy.2025.103981", "Panel regression for district crop yields"),
        ("dup-bench-09", "Topological Defect Lines in Two-Dimensional Conformal Field Theories", "10.1142/S0217732322501930", "arXiv", "10.1142/S0217732322501930", "Defect partition functions and modular invariance"),
        ("dup-bench-10", "Mycobacterium Tuberculosis Iron Homeostasis and Oxidative Defense", "", "arXiv", "10.1128/mBio.01092-17", "Iron regulatory pathways during infection"),
    ]
    for bid, title, doi_a, src_a, doi_b, title_note in base_samples:
        id_a = f"{bid}a"
        id_b = f"{bid}b"
        variant_title = f"{title} [Preprint]" if doi_a == doi_b else f"{title} (Working Version)"
        duplicate_records.append({
            "id": id_a, "title": title, "abstract": title_note, "doi": doi_a,
            "primary_source": src_a, "sources": [src_a], "year": 2025, "citation_count": 12
        })
        duplicate_records.append({
            "id": id_b, "title": variant_title, "abstract": title_note, "doi": doi_b,
            "primary_source": "OpenAlex", "sources": ["OpenAlex"], "year": 2025, "citation_count": 28
        })
        true_duplicate_pairs.append(sorted([id_a, id_b]))

    # Add 20 distinct non-duplicate distractors including sequential study numbers
    distractors = [
        ("neg-bench-01", "Ontological Mapping of Ancient Sanskrit Texts Using Modern Transformers (Study 1: Syntax)", "10.1000/neg.001", "Study 1 examines Paninian syntax trees."),
        ("neg-bench-02", "Ontological Mapping of Ancient Sanskrit Texts Using Modern Transformers (Study 2: Semantics)", "10.1000/neg.002", "Study 2 models Nyaya epistemic logic."),
        ("neg-bench-03", "Graph Neural Networks for Molecular Docking Affinity Prediction", "10.1000/neg.003", "Predicting ligand binding free energy with equivariant GNNs."),
        ("neg-bench-04", "Variational Quantum Eigensolvers for Small Peptide Folding", "10.1000/neg.004", "Hybrid quantum-classical peptide conformation optimization."),
        ("neg-bench-05", "Zero-Knowledge Proofs for Verifiable Academic Credential Ledgers", "10.1000/neg.005", "zk-SNARK verification protocols for university transcripts."),
        ("neg-bench-06", "Public Health Surveillance Dashboards Using Wastewater Metagenomics", "10.1000/neg.006", "Pathogen lineage tracking across municipal sewersheds."),
        ("neg-bench-07", "Urban Heat Island Mitigation via Permeable Pavement Materials", "10.1000/neg.007", "Thermal albedo measurements across Bengaluru wards."),
        ("neg-bench-08", "Epigenetic Chromatin Accessibility Changes During T-Cell Exhaustion", "10.1000/neg.008", "ATAC-seq profiling in chronic viral models."),
        ("neg-bench-09", "Sparse Mixture-of-Experts Pretraining for Low-Resource Indic Languages", "10.1000/neg.009", "Routing efficiency across 14 billion tokens of Kannada and Sanskrit."),
        ("neg-bench-10", "Microfinance Credit Default Forecasting via Temporal Attention", "10.1000/neg.010", "Longitudinal borrower risk scoring in rural cooperatives."),
    ]
    for did, title, doi, abs_txt in distractors:
        duplicate_records.append({
            "id": did, "title": title, "abstract": abs_txt, "doi": doi,
            "primary_source": "Crossref", "sources": ["Crossref"], "year": 2025, "citation_count": 9
        })

    # Holdout recommendation sets for active users with >= 6 saves
    rec_holdouts = []
    for uid, saved_ids in sorted(user_saves.items()):
        if len(saved_ids) >= 6 and uid.startswith("usr-") and not uid.startswith("usr-synth-"):
            train_ids = saved_ids[:-2]
            holdout_ids = saved_ids[-2:]
            rec_holdouts.append({"user_id": uid, "train_paper_ids": train_ids, "holdout_paper_ids": holdout_ids})
        if len(rec_holdouts) >= 10:
            break

    # Planted F7 Anomaly / Spam evaluation set (in-memory evaluation without dirtying live community feed)
    now = datetime.now(timezone.utc)
    spam_eval_posts = [
        # True spam actors (4)
        *[
            {"id": f"eval-spam-b1-{i}", "author_id": "eval-spammer-burst", "authorName": "Spam Bot Alpha",
             "title": f"Urgent publication offer #{i}", "content": "Publish SCI paper in 24h guaranteed",
             "tags": ["AI"], "created_at": (now - timedelta(minutes=10 - i)).isoformat()}
            for i in range(6)
        ],
        {"id": "eval-spam-kw-1", "author_id": "eval-spammer-kw1", "authorName": "Crypto Promo",
         "title": "Free Crypto Airdrop Bonus Click Here", "content": "Visit telegram now to claim guaranteed crypto",
         "tags": ["Crypto"], "created_at": now.isoformat()},
        {"id": "eval-spam-kw-2", "author_id": "eval-spammer-kw2", "authorName": "Essay Mill",
         "title": "Buy Thesis Fast Guaranteed Publication", "content": "Contact whatsapp essay mill 100% pass",
         "tags": ["Thesis"], "created_at": now.isoformat()},
        {"id": "eval-spam-b2-0", "author_id": "eval-spammer-dupbot", "authorName": "Mirror Bot",
         "title": "Win Cash Prize Research Grant", "content": "Free money lottery grant click link now",
         "tags": ["Grant"], "created_at": now.isoformat()},
        # Benign academic actors (4)
        {"id": "eval-benign-1", "author_id": "eval-scholar-1", "authorName": "Prof. Subramanya",
         "title": "Crystal structure helicase seminar", "content": "Department colloquium tomorrow at 4pm.",
         "tags": ["Biology"], "created_at": now.isoformat()},
        {"id": "eval-benign-2", "author_id": "eval-scholar-2", "authorName": "Dr. Shobana Nair",
         "title": "Federated GNN benchmark dataset released", "content": "Code and split indices available on GitHub.",
         "tags": ["AI"], "created_at": now.isoformat()},
        {"id": "eval-benign-3", "author_id": "eval-scholar-3", "authorName": "Aarav Sharma",
         "title": "Reading group notes on Lattice Cryptography", "content": "Proof sketch for ML-KEM security reduction.",
         "tags": ["Cryptography"], "created_at": now.isoformat()},
        {"id": "eval-benign-4", "author_id": "eval-scholar-4", "authorName": "Ananya Iyer",
         "title": "Karnataka Agro-Econometric Panel", "content": "Cleaned yield series for 30 districts.",
         "tags": ["Economics"], "created_at": now.isoformat()},
    ]

    benchmark = {
        "generated_at": now.isoformat(),
        "corpus_size": len(db.papers),
        "search_queries": search_queries,
        "duplicate_benchmark": {
            "records": duplicate_records,
            "true_duplicate_pairs": true_duplicate_pairs,
        },
        "recommendation_holdouts": rec_holdouts,
        "anomaly_and_trend_benchmark": {
            "posts": spam_eval_posts,
            "true_spam_actors": [
                "eval-spammer-burst",
                "eval-spammer-kw1",
                "eval-spammer-kw2",
                "eval-spammer-dupbot",
            ],
            "true_benign_actors": [
                "eval-scholar-1",
                "eval-scholar-2",
                "eval-scholar-3",
                "eval-scholar-4",
            ],
            "true_spike_topics": [t[0] for t in CURATED_TOPICS if t[2] >= 2.0],
        },
    }

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(benchmark, f, indent=2)
    print(f"[GroundTruth] Wrote evaluation benchmark -> {out_path}")


def main():
    db = OperationalDatabase()
    _seed_posts(db)
    user_saves = _seed_saves_and_follows(db)
    db.save()
    print(f"[Seed] Saved operational_store: papers={len(db.papers)}, users={len(db.users)}, saves={len(db.saves)}, posts={len(db.posts)}, follows={len(db.follows)}")
    _rebuild_bronze_silver(db)
    _rebuild_gold_warehouse(db)
    _write_evaluation_benchmark(db, user_saves)


if __name__ == "__main__":
    main()
