import math
from collections import Counter
from datetime import datetime, timezone
from typing import Any, Dict, List
from ml.graph_analysis.citation_rank import resolve_and_merge_duplicates
from warehouse.duckdb.warehouse_engine import warehouse


class TrendAndSpamDetector:
    """F7 Live Sliding-Window Trends, Z-Score Velocity Spikes, and Anomaly/Spam Detector."""

    def __init__(self, db_repo):
        self.db = db_repo

    def get_trending_topics(self, limit: int = 10, window_days: int = 30) -> List[Dict[str, Any]]:
        """
        Compute live trending topics over sliding windows from DuckDB fact_research_activity
        enriched with live operational post tags & recent search queries, scoring spikes via Poisson Z-score.
        """
        warehouse.ensure_populated(self.db)
        rows = warehouse.get_sliding_window_topic_trends(window_days=window_days)

        # Merge operational discussion tags and search volume signals
        tag_boost: Counter = Counter()
        for post in self.db.posts.values():
            for tag in post.get("tags") or []:
                tag_boost[tag.lower()] += 3
        for s in self.db.search_history[-100:]:
            q = (s.get("query") or "").strip().lower()
            if q:
                tag_boost[q] += 2

        results = []
        for row in rows:
            topic = row["topic_name"]
            c = int(row["current_count"] or 0)
            b = int(row["prev_count"] or 0)
            for tag_k, boost in tag_boost.items():
                if tag_k in topic.lower() or topic.lower() in tag_k:
                    c += boost

            growth_pct = round(((c - b) / max(1, b)) * 100, 1)
            z_score = round((c - b) / math.sqrt(max(10, b)), 2)

            matching_papers = [
                p
                for p in self.db.papers.values()
                if topic.split()[0].lower() in (p.get("title", "") + " " + p.get("abstract", "")).lower()
            ]

            is_spike = z_score >= 2.0 and growth_pct >= 100.0
            status = "ACCELERATING" if is_spike else ("RISING" if growth_pct >= 20.0 else "STEADY")
            results.append({
                "id": topic.lower().replace(" ", "-").replace("&", "and"),
                "topic": topic,
                "weekly_activity": c,
                "baseline_activity": b,
                "paper_count": len(matching_papers),
                "unique_researchers": int(row["unique_researchers"] or 0),
                "department_reach": int(row["department_reach"] or 0),
                "growth_percentage": growth_pct,
                "z_score": z_score,
                "is_spike": is_spike,
                "status": status,
                "window_days": window_days,
            })

        results.sort(key=lambda x: (x["z_score"], x["weekly_activity"]), reverse=True)
        return results[:limit]

    def get_moderation_flags(self) -> List[Dict[str, Any]]:
        """
        Detect live anomaly/spam flags from duplicate paper clusters, repetitive promotional post bursts,
        and excessive search query spikes, merged with persisted admin/user reports.
        """
        detected: List[Dict[str, Any]] = []
        existing_ids = {f.get("id") for f in self.db.moderation_flags}

        # 1. Live Duplicate Cluster Detection (MinHash/LSH Entity Resolution)
        _, merged_pairs = resolve_and_merge_duplicates(list(self.db.papers.values()))
        if merged_pairs:
            flag_id = "flag-auto-dup-clusters"
            if flag_id not in existing_ids:
                detected.append({
                    "id": flag_id,
                    "type": "DUPLICATE_PAPER_CLUSTER",
                    "actor_id": "sys-entity-resolution",
                    "actor_name": "MinHash/LSH Entity Resolution Engine",
                    "reason": f"Detected {len(merged_pairs)} near-duplicate scholarly preprint/DOI pairs merged canonically",
                    "severity": "LOW",
                    "status": "MERGED_CANONICAL",
                    "detected_at": datetime.now(timezone.utc).isoformat(),
                })

        # 2. Live Spam/Burst Detection on Posts (duplicate links / rapid repeats per author)
        author_post_counts: Counter = Counter()
        spam_keywords = (
            "predatory",
            "buy citations",
            "buy thesis",
            "essay mill",
            "guaranteed publication",
            "100% pass",
            "crypto airdrop",
            "win cash",
            "free money",
            "lottery",
            "whatsapp",
            "telegram",
            "click link",
            "click here",
            "promo",
        )
        for pid, post in self.db.posts.items():
            author = post.get("author") or {}
            aid = author.get("id") or post.get("author_id") or "unknown"
            author_post_counts[aid] += 1
            body = f"{post.get('title', '')} {post.get('content', '')}".lower()
            if any(k in body for k in spam_keywords) or author_post_counts[aid] >= 6:
                fid = f"flag-auto-spam-{aid}"
                if fid not in existing_ids and all(d["id"] != fid for d in detected):
                    detected.append({
                        "id": fid,
                        "type": "SPAM_BURST",
                        "actor_id": aid,
                        "actor_name": author.get("name", aid),
                        "reason": f"Suspicious promotional keywords or high-burst posting detected ({author_post_counts[aid]} posts)",
                        "severity": "HIGH",
                        "status": "PENDING_REVIEW",
                        "detected_at": datetime.now(timezone.utc).isoformat(),
                    })

        # 3. Search Velocity Spike Monitoring
        if len(self.db.search_history) > 80:
            query_counts = Counter((s.get("query") or "").lower() for s in self.db.search_history[-100:] if s.get("query"))
            top_q, cnt = query_counts.most_common(1)[0] if query_counts else ("", 0)
            if cnt >= 25 and "flag-auto-search-spike" not in existing_ids:
                detected.append({
                    "id": "flag-auto-search-spike",
                    "type": "ANOMALOUS_SEARCH_VOLUME",
                    "actor_id": "sys-search-watchdog",
                    "actor_name": "Search Traffic Watchdog",
                    "reason": f"Repeated automated query burst detected on '{top_q}' ({cnt} hits in rolling window)",
                    "severity": "MEDIUM",
                    "status": "RATE_LIMITED",
                    "detected_at": datetime.now(timezone.utc).isoformat(),
                })

        return [*self.db.moderation_flags, *detected]
