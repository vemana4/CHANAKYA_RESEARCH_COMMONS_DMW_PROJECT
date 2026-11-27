from collections import defaultdict
from typing import Any, Dict, List, Optional, Set


class RecommenderEngine:
    """
    F6 Recommendation Engine:
      1. Hybrid Content + User-User Collaborative Filtering + Cold-Start Fallback
      2. Collaborator Matchmaking (Shared Interests + Cross/Intra-Department Affinity)
      3. Association Rule Mining (Support, Confidence, Lift for 'Members who saved this also saved')
    """

    def __init__(self, db_repo):
        self.db = db_repo

    def _build_user_baskets(self) -> Dict[str, Set[str]]:
        baskets: Dict[str, Set[str]] = defaultdict(set)
        for s in self.db.saves.values():
            uid = s.get("user_id")
            pid = s.get("paper_id")
            if uid and pid:
                baskets[uid].add(pid)
        return baskets

    def recommend_papers(self, user_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Hybrid Content-Based + Collaborative Filtering recommendations with Cold-Start handling."""
        user_profile = self.db.profiles.get(user_id, {})
        raw_interests = list(user_profile.get("research_interests") or []) + list(user_profile.get("followed_topics") or [])
        user_interests = {i.lower().strip() for i in raw_interests if str(i).strip()}
        user_dept = (user_profile.get("department") or "").lower()

        baskets = self._build_user_baskets()
        my_saves = baskets.get(user_id, set())

        # Collaborative filtering: Jaccard similarity against peer save baskets
        cf_scores: Dict[str, float] = defaultdict(float)
        cf_peers: Dict[str, int] = defaultdict(int)
        if my_saves:
            for other_uid, other_saves in baskets.items():
                if other_uid == user_id or not other_saves:
                    continue
                inter = len(my_saves & other_saves)
                if inter == 0:
                    continue
                union = len(my_saves | other_saves)
                jaccard = inter / max(1, union)
                for candidate_pid in other_saves - my_saves:
                    cf_scores[candidate_pid] += jaccard
                    cf_peers[candidate_pid] += 1

        is_cold_start = (len(user_interests) == 0 and len(my_saves) == 0)

        recommendations = []
        for p_id, paper in self.db.papers.items():
            if p_id in my_saves:
                continue

            title_text = (paper.get("title") or "").lower()
            abstract_text = (paper.get("abstract") or "").lower()
            combined_text = f"{title_text} {abstract_text}"

            matching_interests = [i for i in user_interests if i in combined_text]
            content_score = len(matching_interests) * 2.5
            dept_boost = 0.8 if (user_dept and user_dept in combined_text) else 0.0
            cf_score = cf_scores.get(p_id, 0.0) * 6.0

            citations = int(paper.get("citation_count", 0) or 0)
            saved_cnt = int(paper.get("saved_by_count", 0) or 0)
            popularity = (citations / 400.0) + (saved_cnt * 0.25)

            total_score = content_score + cf_score + dept_boost + popularity

            if is_cold_start:
                reason = f"Cold-start seminal pick ({citations} citations) relevant to {paper.get('department', 'University Research')}"
                algo = "cold_start_popularity_v1"
            elif cf_peers.get(p_id, 0) > 0 and matching_interests:
                reason = f"Matches '{matching_interests[0]}' and saved by {cf_peers[p_id]} peer scholar(s)"
                algo = "hybrid_cf_content_v2"
            elif cf_peers.get(p_id, 0) > 0:
                reason = f"Collaborative filtering: saved by {cf_peers[p_id]} scholar(s) with similar library"
                algo = "collaborative_filtering_v2"
            elif matching_interests:
                reason = f"Matches your interest in {', '.join(matching_interests[:2])}"
                algo = "content_based_v2"
            else:
                reason = "High-impact scholarly paper across Chanakya University collections"
                algo = "popularity_fallback_v1"

            recommendations.append({
                "paper": paper,
                "score": round(total_score, 3),
                "reason": reason,
                "algorithm": algo,
            })

        recommendations.sort(key=lambda x: x["score"], reverse=True)
        return recommendations[:limit]

    def recommend_collaborators(self, user_id: str, limit: int = 5) -> List[Dict[str, Any]]:
        """Find university members working on overlapping research topics or library co-saves."""
        user_profile = self.db.profiles.get(user_id, {})
        raw_interests = list(user_profile.get("research_interests") or []) + list(user_profile.get("followed_topics") or [])
        user_interests = {i.lower().strip() for i in raw_interests if str(i).strip()}
        user_dept = user_profile.get("department", "")

        baskets = self._build_user_baskets()
        my_saves = baskets.get(user_id, set())

        my_name = (user_profile.get("name") or "").strip().lower()
        candidates = []
        for m_id, prof in self.db.profiles.items():
            if m_id == user_id:
                continue
            their_name = (prof.get("name") or "").strip().lower()
            if my_name and their_name == my_name:
                continue

            their_interests = {i.lower().strip() for i in (prof.get("research_interests") or []) if str(i).strip()}
            common = user_interests & their_interests
            shared_saves = len(my_saves & baskets.get(m_id, set()))

            score = len(common) * 2.5 + shared_saves * 1.5
            is_cross_dept = prof.get("department") != user_dept
            if not is_cross_dept:
                score += 1.0
            elif common:
                score += 0.6  # Reward interdisciplinary cross-school collaboration matches

            if common and is_cross_dept:
                reason = f"Cross-department collaborator in {list(common)[0]} ({prof.get('department')})"
            elif common:
                reason = f"Shared research focus in {list(common)[0]}"
            elif shared_saves > 0:
                reason = f"Saved {shared_saves} overlapping paper(s) in library"
            else:
                reason = f"Active colleague in {prof.get('department', 'Chanakya University')}"

            candidates.append({
                "member": {
                    "id": m_id,
                    "name": prof.get("name"),
                    "role": prof.get("role"),
                    "school": prof.get("school", "School of Engineering"),
                    "department": prof.get("department"),
                    "designation": prof.get("designation"),
                    "avatar": prof.get("avatar", ""),
                    "publications_count": prof.get("publications_count", 0),
                    "research_interests": prof.get("research_interests", []),
                },
                "score": round(score, 2),
                "common_topics": list(common),
                "shared_papers": shared_saves,
                "reason": reason,
            })

        candidates.sort(key=lambda x: x["score"], reverse=True)
        return candidates[:limit]

    def get_also_saved(self, paper_id: str, limit: int = 5) -> List[Dict[str, Any]]:
        """Association Rule Mining (Support, Confidence, Lift) for 'Members who saved this also saved'."""
        baskets = self._build_user_baskets()
        n_baskets = max(1, len(baskets))

        item_support_count: Dict[str, int] = defaultdict(int)
        for uid, items in baskets.items():
            for pid in items:
                item_support_count[pid] += 1

        users_who_saved = {uid for uid, items in baskets.items() if paper_id in items}
        count_a = len(users_who_saved)

        co_save_counts: Dict[str, int] = defaultdict(int)
        for uid in users_who_saved:
            for other_pid in baskets[uid]:
                if other_pid != paper_id:
                    co_save_counts[other_pid] += 1

        results = []
        for other_paper_id, co_cnt in co_save_counts.items():
            other_paper = self.db.papers.get(other_paper_id)
            if not other_paper:
                continue
            count_b = max(1, item_support_count[other_paper_id])
            support = co_cnt / n_baskets
            confidence = co_cnt / max(1, count_a)
            prob_b = count_b / n_baskets
            lift = confidence / max(1e-6, prob_b)
            results.append({
                "paper": other_paper,
                "co_save_frequency": co_cnt,
                "support_score": round(support, 4),
                "confidence_score": round(confidence, 4),
                "lift_score": round(lift, 3),
                "rule_type": "association_rule",
            })

        results.sort(key=lambda x: (x["co_save_frequency"], x["lift_score"]), reverse=True)

        # Graceful fallback when paper has sparse basket transactions
        if not results:
            anchor = self.db.papers.get(paper_id, {})
            anchor_words = {w.lower() for w in (anchor.get("title") or "").split() if len(w) > 4}
            for other_id, other_paper in self.db.papers.items():
                if other_id == paper_id:
                    continue
                other_words = {w.lower() for w in (other_paper.get("title") or "").split() if len(w) > 4}
                overlap = len(anchor_words & other_words)
                if overlap > 0:
                    results.append({
                        "paper": other_paper,
                        "co_save_frequency": 0,
                        "support_score": 0.0,
                        "confidence_score": round(overlap / max(1, len(anchor_words)), 3),
                        "lift_score": 1.0,
                        "rule_type": "topic_similarity_fallback",
                    })
            results.sort(key=lambda x: x["confidence_score"], reverse=True)

        return results[:limit]
