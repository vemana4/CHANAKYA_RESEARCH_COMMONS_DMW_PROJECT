from copy import deepcopy
from datetime import datetime
from fastapi import APIRouter, Query, Request
from pydantic import BaseModel
from typing import Any, Dict, Optional
from app.infrastructure.database.repository import db
from app.infrastructure.cache.upstash_cache import cache
from app.core.security import decode_token
from ml.search.hybrid_search import HybridSearchEngine

router = APIRouter(prefix="/search", tags=["F5 Unified Research Search"])

search_engine = HybridSearchEngine(db)


class SearchRequest(BaseModel):
    query: str
    mode: Optional[str] = "hybrid"  # "hybrid", "keyword", "semantic"
    department: Optional[str] = None
    year: Optional[int] = None


def _apply_user_saved_flags(payload: Dict[str, Any], viewer_id: Optional[str]) -> Dict[str, Any]:
    out = deepcopy(payload)
    saved_ids = (
        {s.get("paper_id") for s in db.saves.values() if s.get("user_id") == viewer_id}
        if viewer_id
        else set()
    )
    results_block = out.get("results") or {}
    for bucket in ("external_papers", "university_library"):
        for item in results_block.get(bucket) or []:
            pid = item.get("id")
            item["is_saved"] = bool(pid and pid in saved_ids)
    return out


@router.post("")
def execute_unified_search(req: SearchRequest, request: Request):
    viewer_id: Optional[str] = None
    auth_hdr = request.headers.get("authorization", "")
    if auth_hdr.startswith("Bearer "):
        try:
            viewer_id = decode_token(auth_hdr.split(" ", 1)[1]).get("sub")
        except Exception:
            viewer_id = None

    clean_q = (req.query or "").strip().lower()
    mode = (req.mode or "hybrid").strip().lower()

    # Record live search counters & recent query stream in Upstash Redis for every search
    cache.cmd("INCR", "crc:search:total_count")
    if clean_q:
        cache.cmd("ZINCRBY", "crc:search:popular_queries", 1, clean_q)
        cache.cmd("LPUSH", "crc:search:recent_log", f"{viewer_id or 'anon'}:{mode}:{clean_q}")
        cache.cmd("LTRIM", "crc:search:recent_log", 0, 49)

    cache_key = f"crc:search:v2:{mode}:{clean_q}:{req.department}:{req.year}"
    cached_result = cache.get(cache_key)
    if cached_result:
        hydrated = _apply_user_saved_flags(cached_result, viewer_id)
        hydrated["cached_by"] = "Upstash Serverless Redis"
        res_block = hydrated.get("results") or {}
        total_found = (
            len(res_block.get("external_papers") or [])
            + len(res_block.get("university_library") or [])
            + len(res_block.get("members") or [])
            + len(res_block.get("posts") or [])
        )
        db.search_history.append({
            "query": req.query,
            "mode": mode,
            "user_id": viewer_id,
            "total_found": total_found,
            "timestamp": datetime.now().isoformat(),
        })
        return hydrated

    results = search_engine.search_unified(
        query=req.query,
        mode=mode,
        department_filter=req.department,
        year_filter=req.year,
        user_id=viewer_id,
    )

    # Store clean non-user-specific copy in Upstash Redis, then overlay per-user is_saved
    cache.set(cache_key, _apply_user_saved_flags(results, None), ttl_seconds=180)
    results["cached_by"] = "LIVE Compute (Now saved to Upstash Redis)"
    return results


@router.get("/suggestions")
def get_search_suggestions(q: str = Query("")):
    sample_topics = [
        "Graph Neural Networks", "Quantum Machine Learning", "Vedic Epistemology & NLP",
        "CRISPR-Cas9 Therapeutics", "Public Health Governance", "Post-Quantum Cryptography",
        "Financial Econometrics", "Multimodal Transformers", "Retrieval-Augmented Generation",
    ]
    matches = [t for t in sample_topics if q.lower() in t.lower()] if q else sample_topics[:5]
    return matches[:5]


@router.get("/history")
def get_search_history(limit: int = 20):
    return db.search_history[-limit:]
