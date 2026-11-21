import re
import math
from typing import Any, Dict, List, Optional
from datetime import datetime

class HybridSearchEngine:
    """F5 Unified Research Search Engine with 4-Panel Hybrid Ranking (Keyword + Semantic Vector Fusion)."""
    
    def __init__(self, db_repo):
        self.db = db_repo

    def _tokenize(self, text: str) -> List[str]:
        return re.findall(r"\w+", (text or "").lower())

    def _compute_keyword_score(self, query_tokens: List[str], text: str) -> float:
        """TF-IDF style term frequency score."""
        if not query_tokens or not text:
            return 0.0
        target_tokens = self._tokenize(text)
        if not target_tokens:
            return 0.0
        matches = sum(1 for q in query_tokens if q in target_tokens)
        return matches / (len(query_tokens) + 0.1)

    def _compute_semantic_score(self, query_tokens: List[str], text: str) -> float:
        """Lightweight semantic cosine-similarity simulation over conceptual keywords."""
        if not query_tokens or not text:
            return 0.0
        target_tokens = set(self._tokenize(text))
        intersection = set(query_tokens).intersection(target_tokens)
        if not intersection:
            return 0.0
        return len(intersection) / math.sqrt(len(query_tokens) * len(target_tokens))

    def search_unified(
        self,
        query: str,
        mode: str = "hybrid",
        department_filter: Optional[str] = None,
        year_filter: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Executes unified search and returns results across 4 distinct panels:
        1. external_papers
        2. university_library
        3. members
        4. posts
        """
        start_time = datetime.now()
        q_tokens = self._tokenize(query)

        # 1. External & Canonical Papers
        paper_candidates = []
        for p_id, p in self.db.papers.items():
            if year_filter and p.get("year") != year_filter:
                continue

            title_kw = self._compute_keyword_score(q_tokens, p.get("title", ""))
            abs_kw = self._compute_keyword_score(q_tokens, p.get("abstract", ""))
            author_kw = self._compute_keyword_score(q_tokens, " ".join(p.get("authors", [])))
            semantic = self._compute_semantic_score(q_tokens, f"{p.get('title', '')} {p.get('abstract', '')}")
            
            citations = min(int(p.get("citation_count", 0)) / 500.0, 1.0)
            recency = max(0.0, (int(p.get("year", 2024)) - 2020) / 7.0)

            if mode == "keyword":
                final_score = 0.5 * title_kw + 0.3 * abs_kw + 0.2 * author_kw
            elif mode == "semantic":
                final_score = semantic
            else: # Hybrid
                final_score = (
                    0.35 * title_kw +
                    0.25 * abs_kw +
                    0.20 * semantic +
                    0.10 * citations +
                    0.10 * recency
                )

            if final_score > 0.05 or not q_tokens:
                paper_candidates.append({
                    "id": p_id,
                    "title": p.get("title"),
                    "abstract": p.get("abstract"),
                    "authors": p.get("authors", []),
                    "year": p.get("year"),
                    "doi": p.get("doi"),
                    "primary_source": p.get("primary_source", "arXiv"),
                    "sources": p.get("sources", [p.get("primary_source", "arXiv")]),
                    "citation_count": p.get("citation_count", 0),
                    "score": round(final_score, 4)
                })

        paper_candidates.sort(key=lambda x: x["score"], reverse=True)
        external_results = [p for p in paper_candidates if p["primary_source"] in ["arXiv", "OpenAlex", "Semantic Scholar"]][:15]
        library_results = [p for p in paper_candidates if p["primary_source"] in ["Chanakya Repository", "Institutional Vault", "Faculty Preprints"]][:15]
        
        # If library results sparse, partition top papers
        if not library_results and paper_candidates:
            library_results = paper_candidates[10:20]

        # 2. Members / Faculty / Researchers
        member_results = []
        for u_id, prof in self.db.profiles.items():
            if department_filter and prof.get("department") != department_filter:
                continue

            name_score = self._compute_keyword_score(q_tokens, prof.get("name", ""))
            dept_score = self._compute_keyword_score(q_tokens, prof.get("department", ""))
            interest_score = self._compute_keyword_score(q_tokens, " ".join(prof.get("research_interests", [])))
            m_score = 0.4 * name_score + 0.3 * dept_score + 0.3 * interest_score

            if m_score > 0.05 or not q_tokens:
                member_results.append({
                    "id": u_id,
                    "name": prof.get("name"),
                    "role": prof.get("role", "researcher"),
                    "department": prof.get("department"),
                    "designation": prof.get("designation"),
                    "research_interests": prof.get("research_interests", []),
                    "followers_count": len(self.db.follows.get(u_id, set())),
                    "score": round(m_score, 4)
                })

        member_results.sort(key=lambda x: x["score"], reverse=True)

        # 3. Posts & Community Discussions
        post_results = []
        for post_id, post in self.db.posts.items():
            title_score = self._compute_keyword_score(q_tokens, post.get("title", ""))
            content_score = self._compute_keyword_score(q_tokens, post.get("content", ""))
            tag_score = self._compute_keyword_score(q_tokens, " ".join(post.get("tags", [])))
            p_score = 0.4 * title_score + 0.3 * content_score + 0.3 * tag_score

            if p_score > 0.05 or not q_tokens:
                post_results.append({
                    "id": post_id,
                    "title": post.get("title"),
                    "content": post.get("content")[:200] + "...",
                    "author": post.get("author", {}),
                    "tags": post.get("tags", []),
                    "upvotes": post.get("upvotes", 0),
                    "created_at": post.get("created_at"),
                    "score": round(p_score, 4)
                })

        post_results.sort(key=lambda x: x["score"], reverse=True)

        elapsed_ms = int((datetime.now() - start_time).total_seconds() * 1000)
        
        # Log to search history
        self.db.search_history.append({
            "query": query,
            "mode": mode,
            "total_found": len(external_results) + len(library_results) + len(member_results) + len(post_results),
            "timestamp": datetime.now().isoformat()
        })

        return {
            "query": query,
            "mode": mode,
            "results": {
                "external_papers": external_results[:12],
                "university_library": library_results[:12],
                "members": member_results[:10],
                "posts": post_results[:10]
            },
            "metadata": {
                "total": len(external_results) + len(library_results) + len(member_results) + len(post_results),
                "took_ms": elapsed_ms,
                "index_version": "v1.4-hybrid"
            }
        }
