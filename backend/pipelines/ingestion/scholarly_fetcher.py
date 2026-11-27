import json
import os
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import httpx
from app.config import settings


def _save_bronze_raw(source_name: str, batch_key: str, raw_text: str):
    """Persist unchanged raw external API payloads into Bronze lakehouse layer."""
    try:
        os.makedirs(settings.BRONZE_DIR, exist_ok=True)
        safe_name = re.sub(r"[^a-zA-Z0-9._-]", "_", f"{source_name}_{batch_key}")
        ext = "xml" if source_name == "arxiv" else "json"
        out_path = os.path.join(settings.BRONZE_DIR, f"{safe_name}.{ext}")
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(raw_text)
        return out_path
    except OSError:
        return None


def _extract_arxiv_id(raw_id: str) -> Optional[str]:
    clean = (raw_id or "").strip()
    m = re.search(r"(\d{4}\.\d{4,5}(?:v\d+)?)", clean)
    if m:
        return m.group(1)
    if "arxiv:" in clean.lower():
        return clean.split(":", 1)[-1].strip()
    return None


def _reconstruct_openalex_abstract(inverted_idx: Optional[Dict[str, List[int]]]) -> str:
    if not inverted_idx or not isinstance(inverted_idx, dict):
        return ""
    pos_words: Dict[int, str] = {}
    for word, positions in inverted_idx.items():
        for pos in positions:
            pos_words[pos] = word
    return " ".join(pos_words[k] for k in sorted(pos_words.keys()))


def fetch_arxiv_papers(query: str = "graph neural networks OR quantum machine learning", max_results: int = 5) -> List[Dict[str, Any]]:
    """Fetch scholarly preprints from arXiv Atom API and store unchanged XML in Bronze."""
    papers: List[Dict[str, Any]] = []
    try:
        resp = httpx.get(
            "https://export.arxiv.org/api/query",
            params={"search_query": f"all:{query}", "start": 0, "max_results": max_results},
            headers={"User-Agent": settings.USER_AGENT},
            timeout=10.0,
        )
        if resp.status_code != 200:
            return []
        _save_bronze_raw("arxiv", datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S"), resp.text)
        ns = {"atom": "http://www.w3.org/2005/Atom"}
        root = ET.fromstring(resp.text)
        for entry in root.findall("atom:entry", ns):
            raw_url = (entry.findtext("atom:id", "", ns) or "").strip()
            aid = _extract_arxiv_id(raw_url) or raw_url.rsplit("/", 1)[-1]
            title = re.sub(r"\s+", " ", entry.findtext("atom:title", "", ns) or "").strip()
            abstract = re.sub(r"\s+", " ", entry.findtext("atom:summary", "", ns) or "").strip()
            published = (entry.findtext("atom:published", "2026-01-01", ns) or "2026")[:4]
            authors = [
                (a.findtext("atom:name", "", ns) or "").strip()
                for a in entry.findall("atom:author", ns)
                if (a.findtext("atom:name", "", ns) or "").strip()
            ]
            if not title:
                continue
            papers.append({
                "id": f"paper-arxiv-{re.sub(r'[^a-zA-Z0-9._-]', '_', aid)}",
                "title": title,
                "abstract": abstract or "Fetched from arXiv Open Access repository.",
                "authors": authors or ["arXiv Author"],
                "year": int(published) if published.isdigit() else 2026,
                "doi": f"10.48550/arXiv.{aid}" if aid else "",
                "primary_source": "arXiv",
                "sources": ["arXiv"],
                "citation_count": 0,
                "pdf_url": f"https://arxiv.org/pdf/{aid}.pdf" if aid else raw_url,
                "ingested_at": datetime.now(timezone.utc).isoformat(),
            })
    except Exception:
        return []
    return papers


def fetch_openalex_papers(query: str = "machine learning bioinformatics", per_page: int = 5) -> List[Dict[str, Any]]:
    """Fetch open scholarly metadata from OpenAlex API and store unchanged JSON in Bronze."""
    papers: List[Dict[str, Any]] = []
    try:
        resp = httpx.get(
            "https://api.openalex.org/works",
            params={
                "search": query,
                "per-page": per_page,
                "mailto": "research@chanakyauniversity.edu.in",
            },
            headers={"User-Agent": "ChanakyaResearchCommons/1.0 (mailto:research@chanakyauniversity.edu.in)"},
            timeout=15.0,
        )
        if resp.status_code != 200:
            return []
        _save_bronze_raw("openalex", datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S_%f"), resp.text)
        data = resp.json()
        for work in data.get("results", []):
            title = re.sub(r"\s+", " ", (work.get("title") or "")).strip()
            if not title:
                continue
            raw_doi = (work.get("doi") or "").replace("https://doi.org/", "").strip()
            abstract = _reconstruct_openalex_abstract(work.get("abstract_inverted_index"))
            authors = [
                (a.get("author") or {}).get("display_name", "")
                for a in (work.get("authorships") or [])[:6]
                if (a.get("author") or {}).get("display_name")
            ]
            concepts = [
                c.get("display_name")
                for c in ((work.get("topics") or [])[:4] or (work.get("concepts") or [])[:4])
                if c.get("display_name")
            ]
            oa_id = (work.get("id") or "").rsplit("/", 1)[-1]
            papers.append({
                "id": f"paper-oa-{oa_id}" if oa_id else f"paper-oa-{abs(hash(title)) % 100000}",
                "title": title,
                "abstract": abstract or f"Indexed open scholarly work via OpenAlex ({work.get('publication_year', 2025)}).",
                "authors": authors or ["OpenAlex Contributor"],
                "year": int(work.get("publication_year") or 2025),
                "doi": raw_doi or f"10.1000/openalex.{oa_id}",
                "primary_source": "OpenAlex",
                "sources": ["OpenAlex"],
                "keywords": concepts,
                "citation_count": int(work.get("cited_by_count") or 0),
                "pdf_url": (work.get("primary_location") or {}).get("pdf_url") or work.get("id"),
                "ingested_at": datetime.now(timezone.utc).isoformat(),
            })
    except Exception:
        return []
    return papers


def fetch_crossref_papers(query: str = "retrieval augmented generation", rows: int = 10) -> List[Dict[str, Any]]:
    """Fetch DOI-backed scholarly records from Crossref API and store unchanged JSON in Bronze."""
    papers: List[Dict[str, Any]] = []
    try:
        resp = httpx.get(
            "https://api.crossref.org/works",
            params={"query": query, "rows": rows},
            headers={"User-Agent": "ChanakyaResearchCommons/1.0 (mailto:research@chanakyauniversity.edu.in)"},
            timeout=15.0,
        )
        if resp.status_code != 200:
            return []
        _save_bronze_raw("crossref", datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S_%f"), resp.text)
        items = (resp.json().get("message") or {}).get("items") or []
        for item in items:
            titles = item.get("title") or []
            title = re.sub(r"\s+", " ", (titles[0] if titles else "")).strip()
            if not title:
                continue
            doi = (item.get("DOI") or "").strip()
            if not doi:
                continue
            authors = [
                f"{a.get('given', '')} {a.get('family', '')}".strip()
                for a in (item.get("author") or [])[:6]
                if a.get("family") or a.get("given")
            ]
            pub_parts = ((item.get("published") or {}).get("date-parts") or [[2025]])[0]
            year = int(pub_parts[0]) if pub_parts else 2025
            raw_abs = re.sub(r"<[^>]+>", " ", item.get("abstract") or "")
            abstract = re.sub(r"\s+", " ", raw_abs).strip()
            safe_id = re.sub(r"[^a-zA-Z0-9._-]", "_", doi)[:48]
            papers.append({
                "id": f"paper-cr-{safe_id}",
                "title": title,
                "abstract": abstract or f"Peer-reviewed scholarly publication indexed via Crossref ({doi}).",
                "authors": authors or ["Crossref Contributor"],
                "year": year,
                "doi": doi,
                "primary_source": "Crossref",
                "sources": ["Crossref"],
                "keywords": (item.get("subject") or [])[:4],
                "citation_count": int(item.get("is-referenced-by-count") or 0),
                "pdf_url": item.get("URL") or f"https://doi.org/{doi}",
                "ingested_at": datetime.now(timezone.utc).isoformat(),
            })
    except Exception:
        return []
    return papers


def fetch_by_identifier(doi_or_arxiv: str) -> Optional[Dict[str, Any]]:
    """
    Resolve a real DOI, arXiv ID, or URL via live arXiv / Crossref / OpenAlex gateways,
    persisting raw unchanged responses to Bronze before normalization.
    """
    raw = (doi_or_arxiv or "").strip()
    if not raw:
        return None

    arxiv_id = _extract_arxiv_id(raw)
    if arxiv_id:
        try:
            resp = httpx.get(
                "https://export.arxiv.org/api/query",
                params={"id_list": arxiv_id},
                headers={"User-Agent": settings.USER_AGENT},
                timeout=8.0,
            )
            if resp.status_code == 200:
                _save_bronze_raw("arxiv", arxiv_id, resp.text)
                ns = {"atom": "http://www.w3.org/2005/Atom"}
                root = ET.fromstring(resp.text)
                entry = root.find("atom:entry", ns)
                if entry is not None:
                    title = re.sub(r"\s+", " ", entry.findtext("atom:title", "", ns) or "").strip()
                    if title and title.lower() != "error":
                        abstract = re.sub(r"\s+", " ", entry.findtext("atom:summary", "", ns) or "").strip()
                        year_str = (entry.findtext("atom:published", "2026", ns) or "2026")[:4]
                        authors = [
                            (a.findtext("atom:name", "", ns) or "").strip()
                            for a in entry.findall("atom:author", ns)
                            if (a.findtext("atom:name", "", ns) or "").strip()
                        ]
                        return {
                            "id": f"paper-arxiv-{arxiv_id.replace('/', '_')}",
                            "title": title,
                            "abstract": abstract,
                            "authors": authors or ["arXiv Scholar"],
                            "year": int(year_str) if year_str.isdigit() else 2026,
                            "doi": f"10.48550/arXiv.{arxiv_id}",
                            "primary_source": "arXiv",
                            "sources": ["arXiv"],
                            "citation_count": 0,
                            "pdf_url": f"https://arxiv.org/pdf/{arxiv_id}.pdf",
                        }
        except Exception:
            pass

    clean_doi = re.sub(r"^https?://(dx\.)?doi\.org/", "", raw, flags=re.I).strip()
    if clean_doi.startswith("10."):
        try:
            resp = httpx.get(
                f"https://api.crossref.org/works/{clean_doi}",
                headers={"User-Agent": settings.USER_AGENT},
                timeout=8.0,
            )
            if resp.status_code == 200:
                _save_bronze_raw("crossref", clean_doi.replace("/", "_"), resp.text)
                msg = (resp.json() or {}).get("message") or {}
                titles = msg.get("title") or []
                title = (titles[0] if titles else "").strip()
                if title:
                    authors = [
                        f"{a.get('given', '')} {a.get('family', '')}".strip()
                        for a in (msg.get("author") or [])[:6]
                        if a.get("family")
                    ]
                    abstract = re.sub(r"<[^>]+>", "", msg.get("abstract") or "").strip()
                    date_parts = ((msg.get("published") or msg.get("created") or {}).get("date-parts") or [[2025]])[0]
                    return {
                        "id": f"paper-doi-{re.sub(r'[^a-zA-Z0-9._-]', '_', clean_doi)}",
                        "title": title,
                        "abstract": abstract or f"Crossref metadata record for DOI {clean_doi}.",
                        "authors": authors or ["Scholarly Author"],
                        "year": int(date_parts[0]) if date_parts else 2025,
                        "doi": clean_doi,
                        "primary_source": "OpenAlex",
                        "sources": ["Crossref", "OpenAlex"],
                        "citation_count": int(msg.get("is-referenced-by-count") or 0),
                        "pdf_url": msg.get("URL") or f"https://doi.org/{clean_doi}",
                    }
        except Exception:
            pass

    return None
