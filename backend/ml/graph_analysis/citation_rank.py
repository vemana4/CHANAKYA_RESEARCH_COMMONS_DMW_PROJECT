import hashlib
import math
import re
from collections import defaultdict
from typing import Any, Dict, List, Optional, Set, Tuple


def _tokenize_title(text: str) -> List[str]:
    return re.findall(r"[a-z0-9]+", (text or "").lower())


def shingle_tokens(text: str, k: int = 5) -> Set[str]:
    """Generate normalized k-character and word/bigram shingles for MinHash/Jaccard matching."""
    cleaned = re.sub(r"\[preprint\]|\(working version\)|\[working version\]|\(preprint\)", "", (text or "").lower())
    cleaned = re.sub(r"[^a-z0-9\s]", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if not cleaned:
        return set()
    words = cleaned.split()
    shingles: Set[str] = set()
    for w in words:
        shingles.add(w)
    for i in range(max(0, len(words) - 1)):
        shingles.add(f"{words[i]}_{words[i + 1]}")
    for i in range(max(0, len(cleaned) - k + 1)):
        shingles.add(cleaned[i : i + k])
    return shingles


def minhash_signature(shingles: Set[str], num_hashes: int = 64) -> List[int]:
    """Compute compact MinHash signature in pure Python using deterministic SHA-256 salted hashes."""
    if not shingles:
        return [0] * num_hashes
    sig = []
    # 32-bit salted hash families
    shingle_bytes = [s.encode("utf-8") for s in shingles]
    for seed in range(num_hashes):
        seed_prefix = f"{seed}:".encode("utf-8")
        min_val = 0xFFFFFFFF
        for sb in shingle_bytes:
            h = int.from_bytes(hashlib.blake2b(seed_prefix + sb, digest_size=4).digest(), "big")
            if h < min_val:
                min_val = h
        sig.append(min_val)
    return sig


def estimate_jaccard(sig_a: List[int], sig_b: List[int]) -> float:
    if not sig_a or not sig_b or len(sig_a) != len(sig_b):
        return 0.0
    matches = sum(1 for a, b in zip(sig_a, sig_b) if a == b)
    return matches / len(sig_a)


def exact_jaccard(set_a: Set[str], set_b: Set[str]) -> float:
    if not set_a or not set_b:
        return 0.0
    union = set_a | set_b
    return len(set_a & set_b) / len(union) if union else 0.0


def _normalize_doi(doi: Optional[str]) -> str:
    if not doi:
        return ""
    d = doi.strip().lower()
    d = re.sub(r"^https?://(dx\.)?doi\.org/", "", d)
    return d


def _extract_study_tag(title: str) -> str:
    m = re.search(r"\bstudy\s+(\d+)\b", (title or "").lower())
    return m.group(1) if m else ""


def _is_non_arxiv_doi(ndoi: str) -> bool:
    return bool(ndoi) and not ndoi.startswith("10.48550/arxiv")


def resolve_and_merge_duplicates(
    papers: List[Dict[str, Any]],
    jaccard_threshold: float = 0.80,
) -> Tuple[List[Dict[str, Any]], List[Tuple[str, str]]]:
    """
    Entity Resolution via Normalized DOI + LSH (16 bands x 4 MinHash rows) + Exact Shingle Verification.
    Merges near-duplicate records across sources (arXiv, OpenAlex, Semantic Scholar, Repository)
    so each distinct paper appears once with all contributing sources listed.
    """
    n = len(papers)
    if n == 0:
        return [], []

    parent = list(range(n))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a: int, b: int):
        ra, rb = find(a), find(b)
        if ra != rb:
            if ra < rb:
                parent[rb] = ra
            else:
                parent[ra] = rb

    # 1. Exact Normalized DOI Grouping
    doi_buckets: Dict[str, List[int]] = defaultdict(list)
    for idx, p in enumerate(papers):
        ndoi = _normalize_doi(p.get("doi"))
        if ndoi:
            doi_buckets[ndoi].append(idx)
    for idxs in doi_buckets.values():
        for j in idxs[1:]:
            union(idxs[0], j)

    # 2. LSH Candidate Generation + Shingle Jaccard Verification on Title
    shingles_list: List[Set[str]] = []
    signatures: List[List[int]] = []
    lsh_buckets: Dict[Tuple[int, Tuple[int, ...]], List[int]] = defaultdict(list)

    bands = 16
    rows = 4  # 16 * 4 = 64 hashes
    for idx, p in enumerate(papers):
        title_sh = shingle_tokens(p.get("title", ""), k=5)
        shingles_list.append(title_sh)
        sig = minhash_signature(title_sh, num_hashes=bands * rows)
        signatures.append(sig)
        for b in range(bands):
            band_key = (b, tuple(sig[b * rows : (b + 1) * rows]))
            lsh_buckets[band_key].append(idx)

    checked_pairs: Set[Tuple[int, int]] = set()
    merged_pairs: List[Tuple[str, str]] = []

    for bucket in lsh_buckets.values():
        if len(bucket) < 2 or len(bucket) > 50:
            continue
        for i_pos in range(len(bucket)):
            for j_pos in range(i_pos + 1, len(bucket)):
                a, b = bucket[i_pos], bucket[j_pos]
                if a > b:
                    a, b = b, a
                if (a, b) in checked_pairs:
                    continue
                checked_pairs.add((a, b))

                # Guard against merging distinct publisher DOIs or different numbered synthetic studies
                doi_a = _normalize_doi(papers[a].get("doi"))
                doi_b = _normalize_doi(papers[b].get("doi"))
                if _is_non_arxiv_doi(doi_a) and _is_non_arxiv_doi(doi_b) and doi_a != doi_b:
                    continue
                tag_a = _extract_study_tag(papers[a].get("title", ""))
                tag_b = _extract_study_tag(papers[b].get("title", ""))
                if tag_a and tag_b and tag_a != tag_b:
                    continue

                sim_est = estimate_jaccard(signatures[a], signatures[b])
                if sim_est >= max(0.55, jaccard_threshold - 0.15):
                    sim_exact = exact_jaccard(shingles_list[a], shingles_list[b])
                    if sim_exact >= jaccard_threshold:
                        union(a, b)

    # 3. Build Canonical Merged Records
    clusters: Dict[int, List[int]] = defaultdict(list)
    for idx in range(n):
        clusters[find(idx)].append(idx)

    canonical: List[Dict[str, Any]] = []
    for root, members in clusters.items():
        # Pick highest-citation or longest-abstract representative as primary
        members_sorted = sorted(
            members,
            key=lambda i: (int(papers[i].get("citation_count", 0) or 0), len(papers[i].get("abstract", "") or "")),
            reverse=True,
        )
        rep = dict(papers[members_sorted[0]])

        combined_sources: List[str] = []
        for idx in members_sorted:
            p = papers[idx]
            for s in ([p.get("primary_source")] + list(p.get("sources") or [])):
                if s and s not in combined_sources:
                    combined_sources.append(s)

        rep["sources"] = combined_sources or [rep.get("primary_source", "arXiv")]
        rep["duplicate_cluster_size"] = len(members_sorted)
        rep["merged_ids"] = [papers[idx].get("id") for idx in members_sorted if papers[idx].get("id")]

        rep_id = str(rep.get("id", root))
        for idx in members_sorted[1:]:
            other_id = str(papers[idx].get("id", idx))
            a_id, b_id = sorted([rep_id, other_id])
            merged_pairs.append((a_id, b_id))

        canonical.append(rep)

    return canonical, merged_pairs


def compute_citation_pagerank(
    papers: Dict[str, Dict[str, Any]],
    damping: float = 0.85,
    max_iter: int = 25,
) -> Dict[str, float]:
    """
    Pure-Python Power-Iteration PageRank over paper citation & co-topic authority graph.
    Uses explicit 'references' edges when available plus shared-author / topic-citation affinity links,
    returning scores normalized cleanly into [0.0, 1.0].
    """
    paper_ids = list(papers.keys())
    n = len(paper_ids)
    if n == 0:
        return {}

    out_edges: Dict[str, Set[str]] = defaultdict(set)
    # Index top-cited anchors per author/keyword so sparse citation metadata forms connected authority hubs
    topic_hubs: Dict[str, List[str]] = defaultdict(list)
    for pid, p in papers.items():
        for ref in p.get("references") or []:
            if ref in papers and ref != pid:
                out_edges[pid].add(ref)
        words = [w for w in _tokenize_title(p.get("title", "")) if len(w) > 4]
        for w in words[:3]:
            topic_hubs[w].append(pid)

    for w, group in topic_hubs.items():
        if len(group) < 2:
            continue
        hub = max(group, key=lambda pid: int(papers[pid].get("citation_count", 0) or 0))
        for pid in group[:40]:
            if pid != hub:
                out_edges[pid].add(hub)

    # Prior citation teleportation bias (citation-weighted personalized teleport vector)
    total_cit = sum(max(1, int(papers[pid].get("citation_count", 0) or 0)) for pid in paper_ids)
    teleport = {
        pid: max(1, int(papers[pid].get("citation_count", 0) or 0)) / total_cit
        for pid in paper_ids
    }

    ranks = {pid: 1.0 / n for pid in paper_ids}
    in_edges: Dict[str, List[str]] = defaultdict(list)
    out_deg: Dict[str, int] = {}
    for src, targets in out_edges.items():
        out_deg[src] = len(targets)
        for dst in targets:
            in_edges[dst].append(src)

    for _ in range(max_iter):
        dangling_mass = sum(ranks[pid] for pid in paper_ids if out_deg.get(pid, 0) == 0)
        new_ranks: Dict[str, float] = {}
        for pid in paper_ids:
            incoming = sum(ranks[src] / out_deg[src] for src in in_edges.get(pid, []) if out_deg.get(src, 0) > 0)
            new_ranks[pid] = (1.0 - damping) * teleport[pid] + damping * (incoming + dangling_mass * teleport[pid])
        ranks = new_ranks

    max_rank = max(ranks.values()) if ranks else 1.0
    if max_rank <= 0:
        return {pid: 0.0 for pid in paper_ids}
    return {pid: round(val / max_rank, 4) for pid, val in ranks.items()}
