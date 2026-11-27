from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from typing import Optional, List
from app.infrastructure.database.repository import db
from app.infrastructure.cache.upstash_cache import cache
from ml.search.hybrid_search import HybridSearchEngine

router = APIRouter(prefix="/search", tags=["F5 Unified Research Search"])

search_engine = HybridSearchEngine(db)

class SearchRequest(BaseModel):
    query: str
    mode: Optional[str] = "hybrid" # "hybrid", "keyword", "semantic"
    department: Optional[str] = None
    year: Optional[int] = None

@router.post("")
def execute_unified_search(req: SearchRequest):
    # Check Upstash Redis cache first
    cache_key = f"crc:search:{req.mode}:{req.query.strip().lower()}:{req.department}:{req.year}"
    cached_result = cache.get(cache_key)
    if cached_result:
        cached_result["cached_by"] = "Upstash Serverless Redis"
        return cached_result

    results = search_engine.search_unified(
        query=req.query,
        mode=req.mode or "hybrid",
        department_filter=req.department,
        year_filter=req.year
    )

    # Cache in Upstash Redis for 300 seconds (5 minutes)
    cache.set(cache_key, results, ttl_seconds=300)
    results["cached_by"] = "LIVE Compute (Now saved to Upstash Redis)"
    return results

@router.get("/suggestions")
def get_search_suggestions(q: str = Query("")):
    sample_topics = [
        "Graph Neural Networks", "Quantum Machine Learning", "Vedic Epistemology & NLP",
        "CRISPR-Cas9 Therapeutics", "Public Health Governance", "Post-Quantum Cryptography",
        "Financial Econometrics", "Multimodal Transformers", "Retrieval-Augmented Generation"
    ]
    matches = [t for t in sample_topics if q.lower() in t.lower()] if q else sample_topics[:5]
    return matches[:5]

@router.get("/history")
def get_search_history(limit: int = 20):
    return db.search_history[-limit:]
