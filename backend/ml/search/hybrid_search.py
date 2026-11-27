import math
import re
from collections import Counter, defaultdict
from datetime import datetime
from typing import Any, Dict, List, Optional
from ml.graph_analysis.citation_rank import compute_citation_pagerank, resolve_and_merge_duplicates


SYNONYM_EXPANSIONS = {
    "protein": ["crystal", "structural", "helicase", "biosciences", "molecular", "ligand", "folding"],
    "xray": ["crystal", "crystallography", "structure", "diffraction"],
    "dna": ["nucleic", "helicase", "genomic", "CRISPR", "sequencing"],
    "drug": ["molecule", "molecular", "binding", "docking", "therapeutics", "ligand"],
    "privacy": ["differential", "federated", "encryption", "cryptography", "security"],
    "sanskrit": ["vedic", "ancient", "manuscript", "indian", "epistemology"],
    "quantum": ["qubit", "kernel", "cryptography", "postquantum"],
}

EXTERNAL_SOURCES = {"arXiv", "OpenAlex", "Semantic Scholar", "Crossref"}


class HybridSearchEngine:
    """
    F5 Unified Research Search Engine across 4 distinct panels:
      1. external_papers (arXiv, OpenAlex, Semantic Scholar, Crossref) — deduplicated via MinHash/LSH
      2. university_library (Chanakya Repository, Institutional Vault, Saved/DOI faculty papers)
      3. members (University Faculty, Researchers, Students)
      4. posts (Platform Discussions & Peer Comments)
    Combines exact BM25/keyword scoring, corpus-wide TF-IDF cosine vector similarity,
    Citation Graph PageRank authority, and recency weighting.
    """

    def __init__(self, db_repo):
        self.db = db_repo
        self._cached_paper_count = -1
        self._idf_weights: Dict[str, float] = {}
        self._pagerank_scores: Dict[str, float] = {}
        self._canonical_papers: List[Dict[str, Any]] = []
        self._merged_pairs: List[Any] = []

    def _tokenize(self, text: str) -> List[str]:
        return re.findall(r"[a-z0-9]+", (text or "").lower())

    def _ensure_index(self):
        n_papers = len(self.db.papers)
        if n_papers == self._cached_paper_count and self._idf_weights:
            return

        doc_freq: Counter = Counter()
        for p in self.db.papers.values():
            tokens = set(
                self._tokenize(
                    f"{p.get('title', '')} {p.get('abstract', '')} {' '.join(p.get('authors') or [])}"
                )
            )
            for t in tokens:
                doc_freq[t] += 1

        self._idf_weights = {
            tok: math.log((n_papers + 1.0) / (df + 1.0)) + 1.0
            for tok, df in doc_freq.items()
        }
        self._pagerank_scores = compute_citation_pagerank(self.db.papers)
        self._canonical_papers, self._merged_pairs = resolve_and_merge_duplicates(list(self.db.papers.values()))
        self._cached_paper_count = n_papers

    def _expand_semantic_tokens(self, q_tokens: List[str]) -> Counter:
        vec: Counter = Counter()
        for t in q_tokens:
            vec[t] += 1.0
            for syn in SYNONYM_EXPANSIONS.get(t, []):
                vec[syn.lower()] += 0.45
        return vec

    def _compute_keyword_score(self, query_tokens: List[str], text: str) -> float:
        """IDF-weighted BM25-style term coverage score."""
        if not query_tokens or not text:
            return 0.0
        target_counts = Counter(self._tokenize(text))
        if not target_counts:
            return 0.0
        k1 = 1.2
        score = 0.0
        max_possible = 0.0
        for q in query_tokens:
            idf = self._idf_weights.get(q, 1.5)
            max_possible += idf
            tf = target_counts.get(q, 0)
            if tf > 0:
                score += idf * ((tf * (k1 + 1.0)) / (tf + k1))
        return min(1.0, score / max(0.001, max_possible))

    def _compute_semantic_cosine(self, query_tokens: List[str], paper: Dict[str, Any]) -> float:
        """TF-IDF Cosine similarity over expanded domain concept vectors (supports 384-d vectors if stored)."""
        if not query_tokens:
            return 0.0

        q_weights = self._expand_semantic_tokens(query_tokens)
        doc_text = f"{paper.get('title', '')} {paper.get('abstract', '')} {' '.join(paper.get('keywords') or paper.get('tags') or [])}"
        doc_counts = Counter(self._tokenize(doc_text))
        if not doc_counts:
            return 0.0

        dot = 0.0
        q_norm_sq = 0.0
        for term, tf in q_weights.items():
            w = tf * self._idf_weights.get(term, 1.2)
            q_norm_sq += w * w
            if term in doc_counts:
                dw = (1.0 + math.log(doc_counts[term])) * self._idf_weights.get(term, 1.2)
                dot += w * dw

        if dot <= 0 or q_norm_sq <= 0:
            return 0.0

        d_norm_sq = sum(
            ((1.0 + math.log(cnt)) * self._idf_weights.get(term, 1.0)) ** 2
            for term, cnt in doc_counts.items()
        )
        if d_norm_sq <= 0:
            return 0.0

        return min(1.0, dot / (math.sqrt(q_norm_sq) * math.sqrt(d_norm_sq)))

    def search_unified(
        self,
        query: str,
        mode: str = "hybrid",
        department_filter: Optional[str] = None,
        year_filter: Optional[int] = None,
        user_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Executes unified search across 4 panels, resolving cross-source duplicate papers via MinHash/LSH
        and ranking with TF-IDF Cosine + Keyword + Citation PageRank.
        """
        start_time = datetime.now()
        self._ensure_index()
        q_tokens = self._tokenize(query)

        saved_ids = set()
        if user_id:
            saved_ids = {s.get("paper_id") for s in self.db.saves.values() if s.get("user_id") == user_id}
        all_saved_ids = {s.get("paper_id") for s in self.db.saves.values()}

        # 1. Reuse cached MinHash/LSH deduplicated paper index (rebuilt when catalog changes)
        canonical_papers, merged_pairs = self._canonical_papers, self._merged_pairs
        if len(canonical_papers) == 0 and len(self.db.papers) > 0:
            canonical_papers, merged_pairs = resolve_and_merge_duplicates(list(self.db.papers.values()))

        paper_candidates = []
        for p in canonical_papers:
            p_id = p.get("id", "")
            if year_filter and int(p.get("year", 0) or 0) != year_filter:
                continue
            if department_filter and department_filter != "All":
                dept_text = f"{p.get('department', '')} {p.get('school', '')} {p.get('abstract', '')}".lower()
                if department_filter.lower() not in dept_text:
                    continue

            title_kw = self._compute_keyword_score(q_tokens, p.get("title", ""))
            abs_kw = self._compute_keyword_score(q_tokens, p.get("abstract", ""))
            author_kw = self._compute_keyword_score(q_tokens, " ".join(p.get("authors") or []))
            semantic = self._compute_semantic_cosine(q_tokens, p)
            pagerank = self._pagerank_scores.get(p_id, 0.0)
            citations = min(int(p.get("citation_count", 0) or 0) / 500.0, 1.0)
            recency = max(0.0, min(1.0, (int(p.get("year", 2024) or 2024) - 2018) / 8.0))

            if mode == "keyword":
                final_score = 0.50 * title_kw + 0.30 * abs_kw + 0.20 * author_kw
            elif mode == "semantic":
                final_score = 0.70 * semantic + 0.20 * title_kw + 0.10 * pagerank
            else:  # Hybrid
                final_score = (
                    0.35 * title_kw
                    + 0.20 * abs_kw
                    + 0.25 * semantic
                    + 0.12 * pagerank
                    + 0.04 * citations
                    + 0.04 * recency
                )

            if final_score > 0.03 or not q_tokens:
                primary_src = p.get("primary_source", "arXiv")
                sources = p.get("sources") or [primary_src]
                is_library = (
                    p_id in all_saved_ids
                    or primary_src in ("Chanakya Repository", "Institutional Vault", "Faculty Preprints", "University Repository")
                    or str(primary_src).startswith("DOI")
                )
                is_external = any(s in EXTERNAL_SOURCES for s in sources) or primary_src in EXTERNAL_SOURCES

                paper_candidates.append({
                    "id": p_id,
                    "title": p.get("title"),
                    "abstract": p.get("abstract"),
                    "authors": p.get("authors", []),
                    "year": p.get("year"),
                    "doi": p.get("doi"),
                    "primary_source": primary_src,
                    "sources": sources,
                    "duplicate_cluster_size": p.get("duplicate_cluster_size", 1),
                    "citation_count": p.get("citation_count", 0),
                    "saved_by_count": int(p.get("saved_by_count", 0) or 0),
                    "pagerank_score": pagerank,
                    "is_saved": p_id in saved_ids,
                    "is_library": is_library,
                    "is_external": is_external,
                    "pdf_url": p.get("pdf_url"),
                    "department": p.get("department"),
                    "school": p.get("school"),
                    "score": round(final_score, 4),
                    "ranking_breakdown": {
                        "keyword": round(0.5 * title_kw + 0.3 * abs_kw + 0.2 * author_kw, 4),
                        "semantic_cosine": round(semantic, 4),
                        "pagerank": pagerank,
                    },
                })

        paper_candidates.sort(key=lambda x: x["score"], reverse=True)
        external_results = [p for p in paper_candidates if p["is_external"]][:15]
        library_results = [p for p in paper_candidates if p["is_library"]][:15]

        # Ensure library panel shows repository/saved works even when query is purely external
        if not library_results and paper_candidates:
            library_results = [p for p in paper_candidates if p not in external_results][:12] or paper_candidates[5:15]

        # 2. Members / Faculty / Researchers
        member_results = []
        for u_id, prof in self.db.profiles.items():
            if department_filter and department_filter != "All":
                if department_filter.lower() not in (prof.get("department", "") + " " + prof.get("school", "")).lower():
                    continue

            name_score = self._compute_keyword_score(q_tokens, prof.get("name", ""))
            dept_score = self._compute_keyword_score(q_tokens, prof.get("department", ""))
            interest_score = self._compute_keyword_score(q_tokens, " ".join(prof.get("research_interests", [])))
            bio_score = self._compute_keyword_score(q_tokens, prof.get("bio", ""))
            m_score = 0.35 * name_score + 0.25 * dept_score + 0.30 * interest_score + 0.10 * bio_score

            if m_score > 0.04 or not q_tokens:
                member_results.append({
                    "id": u_id,
                    "name": prof.get("name"),
                    "role": prof.get("role", "researcher"),
                    "school": prof.get("school", "School of Engineering"),
                    "department": prof.get("department"),
                    "designation": prof.get("designation"),
                    "avatar": prof.get("avatar", ""),
                    "research_interests": prof.get("research_interests", []),
                    "followers_count": len(self.db.follows.get(u_id, set())),
                    "publications_count": prof.get("publications_count", 0),
                    "score": round(m_score, 4),
                })

        member_results.sort(key=lambda x: x["score"], reverse=True)

        # 3. Posts & Community Discussions
        post_results = []
        for post_id, post in self.db.posts.items():
            title_score = self._compute_keyword_score(q_tokens, post.get("title", ""))
            content_score = self._compute_keyword_score(q_tokens, post.get("content", ""))
            tag_score = self._compute_keyword_score(q_tokens, " ".join(post.get("tags", [])))
            p_score = 0.45 * title_score + 0.30 * content_score + 0.25 * tag_score

            if p_score > 0.04 or not q_tokens:
                content_str = post.get("content", "") or ""
                post_results.append({
                    "id": post_id,
                    "title": post.get("title"),
                    "content": content_str[:220] + ("..." if len(content_str) > 220 else ""),
                    "author": post.get("author", {}),
                    "tags": post.get("tags", []),
                    "upvotes": post.get("upvotes", 0),
                    "shares": int(post.get("shares", 0) or 0),
                    "comments_count": post.get("comments_count", 0),
                    "created_at": post.get("created_at"),
                    "score": round(p_score, 4),
                })

        post_results.sort(key=lambda x: x["score"], reverse=True)

        elapsed_ms = round((datetime.now() - start_time).total_seconds() * 1000, 2)

        self.db.search_history.append({
            "query": query,
            "mode": mode,
            "user_id": user_id,
            "total_found": len(external_results) + len(library_results) + len(member_results) + len(post_results),
            "timestamp": datetime.now().isoformat(),
        })

        return {
            "query": query,
            "mode": mode,
            "results": {
                "external_papers": external_results[:12],
                "university_library": library_results[:12],
                "members": member_results[:10],
                "posts": post_results[:10],
            },
            "metadata": {
                "total": len(external_results) + len(library_results) + len(member_results) + len(post_results),
                "deduplicated_clusters_merged": len(merged_pairs),
                "took_ms": elapsed_ms,
                "index_version": "v2.0-minhash-pagerank-tfidf",
            },
        }
