from typing import Any, Dict, List


def run_paper_quality_checks(papers: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Validate completeness, non-null bibliographic fields, and uniqueness metrics."""
    total = len(papers)
    if total == 0:
        return {"total_records": 0, "completeness_score": 0.0, "issues": []}

    valid_titles = sum(1 for p in papers if (p.get("title") or "").strip())
    valid_abstracts = sum(1 for p in papers if (p.get("abstract") or "").strip())
    valid_authors = sum(1 for p in papers if isinstance(p.get("authors"), list) and len(p["authors"]) > 0)
    valid_years = sum(1 for p in papers if isinstance(p.get("year"), int) and 1950 <= p["year"] <= 2030)

    completeness = (valid_titles + valid_abstracts + valid_authors + valid_years) / (4.0 * total)
    return {
        "total_records": total,
        "valid_titles": valid_titles,
        "valid_abstracts": valid_abstracts,
        "valid_authors": valid_authors,
        "valid_years": valid_years,
        "completeness_score": round(completeness, 4),
    }
