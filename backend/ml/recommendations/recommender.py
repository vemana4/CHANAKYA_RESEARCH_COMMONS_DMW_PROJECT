from collections import defaultdict
from typing import Any, Dict, List, Optional

class RecommenderEngine:
    """F6 Recommendation Engine supporting Content-based, Collaborative Filtering, and Association Rules."""
    
    def __init__(self, db_repo):
        self.db = db_repo

    def recommend_papers(self, user_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Content-based & popularity-weighted recommendations for member."""
        user_profile = self.db.profiles.get(user_id, {})
        user_interests = set([i.lower() for i in user_profile.get("research_interests", [])])
        
        # User's already saved paper IDs to exclude
        saved_paper_ids = set()
        for k, s in self.db.saves.items():
            if s.get("user_id") == user_id:
                saved_paper_ids.add(s.get("paper_id"))

        recommendations = []
        for p_id, paper in self.db.papers.items():
            if p_id in saved_paper_ids:
                continue

            # Calculate content overlap
            title_text = (paper.get("title") or "").lower()
            abstract_text = (paper.get("abstract") or "").lower()
            combined_text = f"{title_text} {abstract_text}"

            overlap_count = 0
            matching_interests = []
            for interest in user_interests:
                if interest in combined_text:
                    overlap_count += 1
                    matching_interests.append(interest)

            citations = int(paper.get("citation_count", 0))
            score = (overlap_count * 2.5) + (citations / 500.0)

            reason = "Popular in your research field"
            if matching_interests:
                reason = f"Matches your interest in {', '.join(matching_interests[:2])}"

            recommendations.append({
                "paper": paper,
                "score": round(score, 3),
                "reason": reason,
                "algorithm": "content_hybrid_v1"
            })

        recommendations.sort(key=lambda x: x["score"], reverse=True)
        return recommendations[:limit]

    def recommend_collaborators(self, user_id: str, limit: int = 5) -> List[Dict[str, Any]]:
        """Find university members working on overlapping research topics."""
        user_profile = self.db.profiles.get(user_id, {})
        user_interests = set([i.lower() for i in user_profile.get("research_interests", [])])
        user_dept = user_profile.get("department", "")

        candidates = []
        for m_id, prof in self.db.profiles.items():
            if m_id == user_id:
                continue

            their_interests = set([i.lower() for i in prof.get("research_interests", [])])
            common = user_interests.intersection(their_interests)
            
            score = len(common) * 2.0
            if prof.get("department") == user_dept:
                score += 1.0 # Intra-department affinity

            reason = f"Collaborates in {list(common)[0]}" if common else f"Department colleague in {prof.get('department')}"

            candidates.append({
                "member": {
                    "id": m_id,
                    "name": prof.get("name"),
                    "role": prof.get("role"),
                    "department": prof.get("department"),
                    "designation": prof.get("designation"),
                    "research_interests": prof.get("research_interests", [])
                },
                "score": round(score, 2),
                "common_topics": list(common),
                "reason": reason
            })

        candidates.sort(key=lambda x: x["score"], reverse=True)
        return candidates[:limit]

    def get_also_saved(self, paper_id: str, limit: int = 5) -> List[Dict[str, Any]]:
        """Association Rule Mining: Members who saved this paper also saved."""
        # Find all users who saved paper_id
        users_who_saved = set()
        for k, save in self.db.saves.items():
            if save.get("paper_id") == paper_id:
                users_who_saved.add(save.get("user_id"))

        # Co-occurrence counts
        co_save_counts = defaultdict(int)
        for k, save in self.db.saves.items():
            u_id = save.get("user_id")
            p_id = save.get("paper_id")
            if u_id in users_who_saved and p_id != paper_id:
                co_save_counts[p_id] += 1

        results = []
        for other_paper_id, count in co_save_counts.items():
            other_paper = self.db.papers.get(other_paper_id)
            if other_paper:
                results.append({
                    "paper": other_paper,
                    "co_save_frequency": count,
                    "support_score": round(count / max(1, len(users_who_saved)), 3)
                })

        results.sort(key=lambda x: x["co_save_frequency"], reverse=True)
        return results[:limit]
