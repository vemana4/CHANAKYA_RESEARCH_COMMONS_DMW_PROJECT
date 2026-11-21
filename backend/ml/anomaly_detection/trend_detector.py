import math
from typing import Any, Dict, List, Optional
from datetime import datetime, timezone

class TrendAndSpamDetector:
    """F7 Trends, Velocity Spikes, and Platform Moderation Watchdog."""
    
    def __init__(self, db_repo):
        self.db = db_repo

    def get_trending_topics(self, limit: int = 10) -> List[Dict[str, Any]]:
        """Calculate trending research topics with growth percentages and spike indicators."""
        # Baseline canonical topics with simulated sliding window frequencies
        topics_data = [
            {"topic": "Graph Neural Networks", "count_7d": 412, "baseline_prev": 180, "is_spike": True},
            {"topic": "Quantum Machine Learning", "count_7d": 328, "baseline_prev": 195, "is_spike": True},
            {"topic": "Vedic Epistemology & NLP", "count_7d": 290, "baseline_prev": 140, "is_spike": True},
            {"topic": "CRISPR-Cas9 Therapeutics", "count_7d": 245, "baseline_prev": 210, "is_spike": False},
            {"topic": "Public Health Governance", "count_7d": 198, "baseline_prev": 175, "is_spike": False},
            {"topic": "Post-Quantum Cryptography", "count_7d": 185, "baseline_prev": 90, "is_spike": True},
            {"topic": "Financial Econometrics", "count_7d": 142, "baseline_prev": 130, "is_spike": False},
            {"topic": "Multimodal Transformers", "count_7d": 310, "baseline_prev": 200, "is_spike": True}
        ]

        results = []
        for item in topics_data:
            c = item["count_7d"]
            b = item["baseline_prev"]
            growth_pct = round(((c - b) / max(1, b)) * 100, 1)
            
            # Z-score spike detection formula: (x - mu) / sigma
            z_score = round((c - b) / math.sqrt(max(10, b)), 2)

            results.append({
                "topic": item["topic"],
                "weekly_activity": c,
                "growth_percentage": growth_pct,
                "z_score": z_score,
                "is_spike": item["is_spike"] or z_score > 2.0,
                "status": "ACCELERATING" if z_score > 2.0 else "STEADY"
            })

        results.sort(key=lambda x: x["weekly_activity"], reverse=True)
        return results[:limit]

    def get_moderation_flags(self) -> List[Dict[str, Any]]:
        """Return flagged abnormal activity, spam accounts, and content reports for Admin."""
        if not self.db.moderation_flags:
            # Seed standard ground-truth evaluation flags
            self.db.moderation_flags = [
                {
                    "id": "flag-001",
                    "type": "SPAM_BURST",
                    "actor_id": "usr-spam-099",
                    "actor_name": "PaperBot Promotional Services",
                    "reason": "14 identical predatory journal links posted within 90 seconds",
                    "severity": "HIGH",
                    "status": "PENDING_REVIEW",
                    "detected_at": datetime.now(timezone.utc).isoformat()
                },
                {
                    "id": "flag-002",
                    "type": "ANOMALOUS_SEARCH_VOLUME",
                    "actor_id": "usr-anon-crawler",
                    "actor_name": "Unidentified Scraper 192.168.1.104",
                    "reason": "Abnormal burst of 4,200 search queries across 3 minutes",
                    "severity": "MEDIUM",
                    "status": "RATE_LIMITED",
                    "detected_at": datetime.now(timezone.utc).isoformat()
                },
                {
                    "id": "flag-003",
                    "type": "DUPLICATE_PAPER_CLUSTER",
                    "actor_id": "sys-entity-resolution",
                    "actor_name": "Entity Resolution Engine",
                    "reason": "Detected 3 duplicate arXiv preprint submissions with slight title variations",
                    "severity": "LOW",
                    "status": "MERGED_CANONICAL",
                    "detected_at": datetime.now(timezone.utc).isoformat()
                }
            ]
        return self.db.moderation_flags
