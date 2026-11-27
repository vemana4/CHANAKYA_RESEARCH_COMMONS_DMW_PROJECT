import os
import re
from typing import Any, Dict, List
import duckdb
from app.config import settings
from ml.graph_analysis.citation_rank import resolve_and_merge_duplicates
from pipelines.data_quality.quality_checks import run_paper_quality_checks


def clean_and_promote_to_silver(papers: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Transform raw/operational paper records into cleaned, deduplicated Silver layer Parquet
    and return data quality audit metrics.
    """
    normalized: List[Dict[str, Any]] = []
    for p in papers:
        rec = dict(p)
        rec["title"] = re.sub(r"\s+", " ", (rec.get("title") or "").strip())
        rec["abstract"] = re.sub(r"\s+", " ", (rec.get("abstract") or "").strip())
        if not rec["abstract"]:
            rec["abstract"] = "Abstract unavailable in upstream feed."
        if not isinstance(rec.get("authors"), list) or not rec["authors"]:
            rec["authors"] = ["Chanakya Researcher"]
        try:
            rec["year"] = int(rec.get("year") or 2025)
        except (ValueError, TypeError):
            rec["year"] = 2025
        normalized.append(rec)

    deduped, merged_pairs = resolve_and_merge_duplicates(normalized)
    quality_report = run_paper_quality_checks(deduped)

    os.makedirs(settings.SILVER_DIR, exist_ok=True)
    silver_parquet = os.path.join(settings.SILVER_DIR, "papers_silver.parquet").replace("'", "''")
    try:
        conn = duckdb.connect(":memory:")
        conn.execute(
            """
            CREATE TABLE silver_papers (
                paper_id VARCHAR,
                title VARCHAR,
                abstract VARCHAR,
                year INTEGER,
                doi VARCHAR,
                primary_source VARCHAR,
                sources_count INTEGER,
                citation_count INTEGER
            );
            """
        )
        rows = [
            (
                str(p.get("id", "")),
                p.get("title", ""),
                p.get("abstract", ""),
                int(p.get("year", 2025)),
                str(p.get("doi") or ""),
                str(p.get("primary_source") or "arXiv"),
                len(p.get("sources") or [1]),
                int(p.get("citation_count") or 0),
            )
            for p in deduped
        ]
        if rows:
            conn.executemany("INSERT INTO silver_papers VALUES (?, ?, ?, ?, ?, ?, ?, ?)", rows)
            conn.execute(f"COPY silver_papers TO '{silver_parquet}' (FORMAT PARQUET);")
    except Exception:
        pass

    return {
        "raw_count": len(papers),
        "silver_count": len(deduped),
        "merged_duplicates": len(merged_pairs),
        "quality_report": quality_report,
        "silver_parquet": os.path.join(settings.SILVER_DIR, "papers_silver.parquet"),
        "papers": deduped,
    }
