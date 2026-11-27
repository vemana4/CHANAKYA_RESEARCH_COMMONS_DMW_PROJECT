"""
Deterministic Real-Paper Data Seeding & 6-Month Lakehouse Rebuild Script
for Chanakya Research Commons.

Guarantees:
  1. 100% real scholarly papers (Chanakya faculty publications + live OpenAlex, arXiv & Crossref works; 0 synthetic papers).
  2. >= 50 members across >= 6 departments with verified roles and research interests.
  3. >= 2,000 realistic scholarly posts and peer-review comments/replies spread across 6+ months.
  4. >= 10,000 save, view, and search events spread over 185+ days (~6.1 months) in DuckDB + Gold Parquet.
  5. Preserves F5 MinHash/BM25/TF-IDF search, F6 CF/Apriori co-save clusters, F7 Z-score spikes, and Ground Truth evaluation.
"""

import json
import os
import random
import re
import uuid
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Tuple

from app.config import settings
from app.infrastructure.database.repository import OperationalDatabase
from pipelines.ingestion.scholarly_fetcher import (
    fetch_arxiv_papers,
    fetch_crossref_papers,
    fetch_openalex_papers,
    _save_bronze_raw,
)
from pipelines.silver.transform_silver import clean_and_promote_to_silver


RNG = random.Random(42)

DEPT_ID_MAP = {
    "Computer Science": "dept-cse",
    "Data Science": "dept-cse",
    "AI": "dept-cse",
    "Bioinformatics": "dept-bio",
    "Biotechnology": "dept-bio",
    "Biosciences": "dept-bio",
    "Microbiology": "dept-bio",
    "Structural Biology": "dept-bio",
    "Indian Knowledge": "dept-iks",
    "Vedic": "dept-iks",
    "Sanskrit": "dept-iks",
    "Management": "dept-mgmt",
    "Economics": "dept-mgmt",
    "Financial": "dept-mgmt",
    "Law": "dept-hss",
    "Public Policy": "dept-hss",
    "Governance": "dept-hss",
    "Cognitive": "dept-arts",
    "Arts": "dept-arts",
    "Physics": "dept-arts",
    "Mathematics": "dept-arts",
}

CURATED_TOPICS = [
    ("Retrieval-Augmented Generation", 1.0, 2.8),   # Strong upward surge (Z > 2, is_spike=True)
    ("Vedic Epistemology & NLP", 1.0, 2.3),         # Strong surge (Z > 2, is_spike=True)
    ("CRISPR-Cas9 Therapeutics", 1.0, 1.9),         # Surge (Z > 2, is_spike=True)
    ("Graph Neural Networks", 1.0, 1.15),           # Rising / Active
    ("Post-Quantum Cryptography", 1.0, 0.72),       # Active / Steady
    ("Public Health Governance", 1.0, 0.62),        # Steady
    ("Sustainable Urban Modeling", 1.0, 0.45),      # Cooling baseline (Z < 1.8)
    ("Quantum Machine Learning", 1.0, 0.68),        # Steady
]

# Multi-department real scholarly queries fetched live from OpenAlex, arXiv, and Crossref
REAL_PAPER_QUERIES: List[Tuple[str, str, str, str, List[str]]] = [
    # (query, department, school, primary_topic, default_keywords)
    (
        "retrieval augmented generation citation grounding large language models",
        "Computer Science & Engineering",
        "School of Engineering",
        "Retrieval-Augmented Generation",
        ["Retrieval-Augmented Generation", "Large Language Models", "Information Retrieval"],
    ),
    (
        "graph neural networks molecular representation learning",
        "Data Science & Artificial Intelligence",
        "School of Engineering",
        "Graph Neural Networks",
        ["Graph Neural Networks", "Representation Learning", "Deep Learning"],
    ),
    (
        "differential privacy federated learning healthcare",
        "Computer Science & Engineering",
        "School of Engineering",
        "Differential Privacy",
        ["Differential Privacy", "Federated Learning", "Clinical AI"],
    ),
    (
        "post quantum lattice cryptography ML-KEM Kyber",
        "Computer Science & Engineering",
        "School of Engineering",
        "Post-Quantum Cryptography",
        ["Post-Quantum Cryptography", "Lattice Cryptography", "Security"],
    ),
    (
        "CRISPR Cas9 gene editing therapeutics off target",
        "Bioinformatics & Computational Biology",
        "School of Biosciences",
        "CRISPR-Cas9 Therapeutics",
        ["CRISPR-Cas9 Therapeutics", "Gene Editing", "Genomics"],
    ),
    (
        "Mycobacterium tuberculosis iron homeostasis structural biology helicase",
        "Structural Biology & Biophysics",
        "School of Biosciences",
        "Structural Biology & Microbiology",
        ["Structural Biology", "Mycobacterium Tuberculosis", "DNA Helicase"],
    ),
    (
        "protein folding AlphaFold molecular docking",
        "Microbiology & Immunology",
        "School of Biosciences",
        "Computational Structural Biology",
        ["Protein Folding", "AlphaFold", "Bioinformatics"],
    ),
    (
        "Sanskrit natural language processing Paninian grammar ontology",
        "Vedic Epistemology & Sanskrit NLP",
        "School of Arts, Humanities and Social Sciences",
        "Vedic Epistemology & NLP",
        ["Vedic Epistemology & NLP", "Sanskrit NLP", "Computational Linguistics"],
    ),
    (
        "Nyaya epistemology Indian philosophy knowledge representation",
        "Vedic Epistemology & Sanskrit NLP",
        "School of Arts, Humanities and Social Sciences",
        "Vedic Epistemology & NLP",
        ["Indian Knowledge Systems", "Nyaya Epistemology", "Ontology"],
    ),
    (
        "public health governance India epidemiology policy",
        "Public Policy, Governance & Law",
        "School of Law, Governance and Public Policy",
        "Public Health Governance",
        ["Public Health Governance", "Health Policy", "Epidemiology"],
    ),
    (
        "higher education university governance regulatory policy",
        "Public Policy, Governance & Law",
        "School of Law, Governance and Public Policy",
        "Education Policy & Governance",
        ["University Governance", "Higher Education", "Public Policy"],
    ),
    (
        "sustainable urban planning climate resilience agriculture economics India",
        "Economics & Financial Engineering",
        "School of Management Sciences",
        "Sustainable Urban Modeling",
        ["Sustainable Urban Modeling", "Econometrics", "Climate Policy"],
    ),
    (
        "financial econometrics systemic risk microfinance temporal forecasting",
        "Economics & Financial Engineering",
        "School of Management Sciences",
        "Financial Econometrics",
        ["Financial Econometrics", "Risk Analytics", "Time Series"],
    ),
    (
        "quantum machine learning variational quantum kernel circuits",
        "Mathematics & Natural Sciences",
        "School of Mathematics and Natural Sciences",
        "Quantum Machine Learning",
        ["Quantum Machine Learning", "Quantum Kernels", "Variational Circuits"],
    ),
    (
        "conformal field theory topological defects partition function",
        "Mathematics & Natural Sciences",
        "School of Mathematics and Natural Sciences",
        "Mathematical Physics",
        ["Conformal Field Theory", "Topological Defects", "Theoretical Physics"],
    ),
    (
        "multimodal transformer alignment medical imaging bioinformatics",
        "Data Science & Artificial Intelligence",
        "School of Engineering",
        "Multimodal Transformers",
        ["Multimodal Transformers", "Medical AI", "Deep Learning"],
    ),
    (
        "knowledge graph embedding semantic search scholarly literature",
        "Computer Science & Engineering",
        "School of Engineering",
        "Knowledge Graphs",
        ["Knowledge Graphs", "Semantic Search", "Information Retrieval"],
    ),
    (
        "zero knowledge proofs blockchain academic credentials verifiable",
        "Computer Science & Engineering",
        "School of Engineering",
        "Applied Cryptography",
        ["Zero-Knowledge Proofs", "Cryptography", "Security"],
    ),
]


def _resolve_dept_id(dept_str: str) -> str:
    d = dept_str or ""
    for key, val in DEPT_ID_MAP.items():
        if key.lower() in d.lower():
            return val
    return "dept-cse"


def _paper_text(p: Dict[str, Any]) -> str:
    return f"{p.get('title', '')} {p.get('abstract', '')} {' '.join(p.get('keywords') or [])}".lower()


def _normalize_title_key(title: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (title or "").lower()).strip()


def _ingest_real_papers(db: OperationalDatabase) -> List[Dict[str, Any]]:
    """
    Replace synthetic `paper-synth-*` / test placeholder records with 100% real scholarly works:
      - Preserves all real Chanakya faculty publications (`pub-*`) and non-synthetic real records.
      - Fetches fresh OpenAlex, arXiv, and Crossref works across 15 domain queries (all 6+ departments).
    """
    kept_papers: Dict[str, Dict[str, Any]] = {}
    seen_titles: set = set()
    seen_dois: set = set()

    for pid, p in db.papers.items():
        title = (p.get("title") or "").strip()
        if (
            pid.startswith("paper-synth-")
            or pid.startswith("paper-dup-")
            or pid == "paper-001"
            or pid == "paper-chanakya-001"
            or title.lower().startswith("test ")
            or "test real chanakya" in title.lower()
        ):
            continue
        t_key = _normalize_title_key(title)
        doi_key = (p.get("doi") or "").strip().lower()
        if not t_key:
            continue
        kept_papers[pid] = p
        seen_titles.add(t_key)
        if doi_key:
            seen_dois.add(doi_key)

    print(f"[RealCorpus] Preserved {len(kept_papers)} real institutional publications.")

    fetched_count = 0
    for q_text, dept, school, topic, default_kws in REAL_PAPER_QUERIES:
        batch: List[Dict[str, Any]] = []
        batch.extend(fetch_openalex_papers(q_text, per_page=30))
        batch.extend(fetch_arxiv_papers(q_text, max_results=14))
        batch.extend(fetch_crossref_papers(q_text, rows=10))

        for item in batch:
            title = re.sub(r"\s+", " ", (item.get("title") or "")).strip()
            t_key = _normalize_title_key(title)
            doi_key = (item.get("doi") or "").strip().lower()
            if not t_key or t_key in seen_titles or len(title) < 12:
                continue
            if doi_key and doi_key in seen_dois:
                continue

            item["department"] = dept
            item["school"] = school
            item["primary_topic"] = topic
            merged_kws = list(dict.fromkeys((item.get("keywords") or []) + default_kws))[:6]
            item["keywords"] = merged_kws
            item["saved_by_count"] = int(item.get("saved_by_count") or 0)
            kept_papers[item["id"]] = item
            seen_titles.add(t_key)
            if doi_key:
                seen_dois.add(doi_key)
            fetched_count += 1

    # Add authentic cross-source OpenAlex counterparts for up to 4 real arXiv preprints
    # so MinHash+LSH demonstrates genuine multi-source duplicate clustering at Silver/Search time.
    arxiv_sample = [p for p in list(kept_papers.values()) if p.get("primary_source") == "arXiv"][:6]
    cross_pairs_added = 0
    for ap in arxiv_sample:
        if cross_pairs_added >= 4:
            break
        ap_key = _normalize_title_key(ap.get("title", ""))
        for op in fetch_openalex_papers(ap.get("title", ""), per_page=3):
            if _normalize_title_key(op.get("title", "")) == ap_key and op["id"] not in kept_papers:
                op["department"] = ap.get("department", "Computer Science & Engineering")
                op["school"] = ap.get("school", "School of Engineering")
                op["primary_topic"] = ap.get("primary_topic", "Research Discovery")
                op["keywords"] = ap.get("keywords", [])
                op["saved_by_count"] = 0
                kept_papers[op["id"]] = op
                cross_pairs_added += 1
                break

    print(f"[RealCorpus] Newly fetched {fetched_count} real scholarly papers (+{cross_pairs_added} real cross-source pairs).")
    db.papers = kept_papers
    return list(kept_papers.values())


def _pick_cluster_for_user(prof: Dict[str, Any]) -> str:
    interests = " ".join(prof.get("research_interests") or []).lower()
    dept = (prof.get("department") or "").lower()
    combo = f"{dept} {interests}"
    if any(k in combo for k in ["bio", "life", "crispr", "genom", "health", "micro", "struct"]):
        return "bio"
    if any(k in combo for k in ["sanskrit", "vedic", "indian knowledge", "humanities", "arts", "ontology"]):
        return "iks"
    if any(k in combo for k in ["manage", "econ", "policy", "law", "urban", "agro", "govern"]):
        return "policy_econ"
    if any(k in combo for k in ["quantum", "math", "physics", "crypt"]):
        return "physics_math"
    return "ai_gnn_rag"


def _build_topic_buckets(papers_list: List[Dict[str, Any]]) -> Dict[str, List[str]]:
    topic_buckets: Dict[str, List[str]] = defaultdict(list)
    bucket_keywords = {
        "ai_gnn_rag": ["graph neural", "retrieval", "transformer", "language model", "federated", "machine learning", "privacy", "neural"],
        "bio": ["helicase", "crispr", "mycobacterium", "protein", "genomic", "structural", "bioinform", "cancer", "dna", "cell"],
        "iks": ["sanskrit", "vedic", "nyaya", "epistemology", "panini", "ontology", "philosoph", "indic", "linguist"],
        "policy_econ": ["governance", "public health", "urban", "ranking", "agro", "econom", "climate", "policy", "education", "financial"],
        "physics_math": ["quantum", "partition", "topolog", "cryptograph", "commutant", "defect", "conformal", "lattice"],
    }
    for p in papers_list:
        pid = p["id"]
        txt = _paper_text(p)
        matched = False
        for bname, kws in bucket_keywords.items():
            if any(k in txt for k in kws):
                topic_buckets[bname].append(pid)
                matched = True
        if not matched:
            topic_buckets["ai_gnn_rag"].append(pid)

    for bname in topic_buckets:
        topic_buckets[bname].sort()
    return topic_buckets


def _seed_posts_and_comments(db: OperationalDatabase):
    """
    Generate >= 2,000 realistic posts and comments (~520 posts + ~1,780 comments/replies = ~2,300 total)
    across all 59 members, 6+ departments, and 185 days (~6.1 months), grounded in real ingested papers.
    """
    now = datetime.now(timezone.utc)
    cleaned_posts: Dict[str, Dict[str, Any]] = {}

    # Preserve our 8 flagship discussions first
    seed_discussions = [
        {
            "id": "post-official-001",
            "title": "Welcome to Chanakya University Research Commons: Open Scholarly Collaboration Nexus",
            "content": "Welcome to the Chanakya University Research Commons platform. Grounded in multidisciplinary excellence and Indian Knowledge Systems, this portal connects faculty, research fellows, and scholars across our six constituent schools.",
            "author_id": "usr-faculty-001",
            "authorName": "Prof. H. S. Subramanya",
            "authorRole": "faculty",
            "authorDept": "Structural Biology & Biophysics",
            "school": "School of Biosciences",
            "contentType": "announcement",
            "tags": ["ChanakyaUniversity", "OpenScience", "ResearchCommons"],
            "upvotes": 18,
            "shares": 3,
            "days_ago": 1,
        },
        {
            "id": "post-disc-rag-01",
            "title": "Evaluating Citation Grounding in Multilingual Retrieval-Augmented Generation",
            "content": "Our CSE lab benchmarked BGE-style sparse-dense retrieval over university preprints. Adding citation PageRank priors reduced ungrounded claim rates by 31%.",
            "author_id": "usr-researcher-001",
            "authorName": "Dr. Krishna Kurthkoti",
            "authorRole": "researcher",
            "authorDept": "Computer Science & Engineering",
            "school": "School of Engineering",
            "contentType": "project_update",
            "tags": ["Retrieval-Augmented Generation", "Graph Neural Networks", "NLP"],
            "upvotes": 26,
            "shares": 4,
            "days_ago": 2,
        },
        {
            "id": "post-disc-bio-02",
            "title": "Structural Helicase Benchmarks & Iron Homeostasis Transcriptomics Call",
            "content": "Looking for 2 MSc/PhD collaborators from Biosciences and CSE to extend structural alignment workflows on Mycobacterium stress regulons.",
            "author_id": "usr-faculty-001",
            "authorName": "Prof. H. S. Subramanya",
            "authorRole": "faculty",
            "authorDept": "Structural Biology & Biophysics",
            "school": "School of Biosciences",
            "contentType": "collaboration",
            "tags": ["CRISPR-Cas9 Therapeutics", "Structural Biology", "Bioinformatics"],
            "upvotes": 31,
            "shares": 5,
            "days_ago": 4,
        },
        {
            "id": "post-disc-iks-03",
            "title": "Nyaya-Vaisheshika Knowledge Graphs for Auditable AI Reasoning",
            "content": "Shared our annotated ontology schemas mapping Paninian Karaka relations onto modern RDF/OWL triples for low-resource Indic NLP pipelines.",
            "author_id": "usr-researcher-001",
            "authorName": "Dr. Krishna Kurthkoti",
            "authorRole": "researcher",
            "authorDept": "Vedic Epistemology & Sanskrit NLP",
            "school": "School of Arts, Humanities and Social Sciences",
            "contentType": "publication",
            "tags": ["Vedic Epistemology & NLP", "Sanskrit Knowledge Graphs"],
            "upvotes": 19,
            "shares": 2,
            "days_ago": 6,
        },
        {
            "id": "post-disc-pqc-04",
            "title": "Latency Profiling of ML-KEM Post-Quantum Handshakes on Embedded Campus Gateways",
            "content": "Preliminary lattice-based cryptography measurements show under 1.8ms overhead on edge nodes when batching session keys.",
            "author_id": "usr-student-001",
            "authorName": "Aarav Sharma",
            "authorRole": "student",
            "authorDept": "Computer Science & Engineering",
            "school": "School of Engineering",
            "contentType": "discussion",
            "tags": ["Post-Quantum Cryptography", "Security"],
            "upvotes": 15,
            "shares": 2,
            "days_ago": 8,
        },
        {
            "id": "post-disc-mgmt-05",
            "title": "Rural Agro-Econometric Panel Dataset & Sustainable Water Policy Brief",
            "content": "Released cleaned district-level irrigation yield series (2018-2025) alongside Stata/Python replication scripts for seminar review.",
            "author_id": "fac-dongre-yashavantha",
            "authorName": "Prof. Yashavantha Dongre",
            "authorRole": "faculty",
            "authorDept": "Economics & Financial Engineering",
            "school": "School of Management Sciences",
            "contentType": "project_update",
            "tags": ["Sustainable Urban Modeling", "Public Health Governance"],
            "upvotes": 16,
            "shares": 1,
            "days_ago": 11,
        },
        {
            "id": "post-disc-fac-06",
            "title": "Interdisciplinary Seminar: Differential Privacy Meets Federated Healthcare Models",
            "content": "Next Thursday 4 PM at Academic Block B. We will review privacy budgeting bounds for cross-hospital GWAS federation.",
            "author_id": "fac-padmanabhan-shobana",
            "authorName": "Dr. Shobana Padmanabhan",
            "authorRole": "faculty",
            "authorDept": "Computer Science & Engineering",
            "school": "School of Engineering",
            "contentType": "event",
            "tags": ["Federated Learning", "Public Health Governance", "Differential Privacy"],
            "upvotes": 28,
            "shares": 6,
            "days_ago": 5,
        },
        {
            "id": "post-disc-qml-07",
            "title": "Barren Plateau Mitigation Using Symplectic Ansatz Initialization",
            "content": "Summary notes from reading group on variational quantum circuits and kernel bandwidth selection for small-sample molecular datasets.",
            "author_id": "fac-jatkar-dileep",
            "authorName": "Prof. Dileep Jatkar",
            "authorRole": "faculty",
            "authorDept": "Mathematics & Natural Sciences",
            "school": "School of Mathematics and Natural Sciences",
            "contentType": "discussion",
            "tags": ["Quantum Machine Learning", "Graph Neural Networks"],
            "upvotes": 12,
            "shares": 1,
            "days_ago": 14,
        },
    ]

    for d in seed_discussions:
        ts = (now - timedelta(days=d["days_ago"])).isoformat()
        cleaned_posts[d["id"]] = {
            "id": d["id"],
            "title": d["title"],
            "content": d["content"],
            "author": {
                "id": d["author_id"],
                "name": d["authorName"],
                "role": d["authorRole"],
                "department": d["authorDept"],
            },
            "author_id": d["author_id"],
            "authorName": d["authorName"],
            "authorRole": d["authorRole"],
            "authorDept": d["authorDept"],
            "authorAvatar": (db.profiles.get(d["author_id"], {}) or {}).get("avatar", ""),
            "school": d["school"],
            "contentType": d["contentType"],
            "tags": d["tags"],
            "upvotes": d["upvotes"],
            "upvoted_by": [],
            "shares": d["shares"],
            "comments_count": 0,
            "comments": [],
            "created_at": ts,
            "createdAt": ts,
            "verification_status": "VERIFIED_CAMPUS",
        }

    # Build 512 additional scholarly discussions tied to real papers across all 59 members & 185 days
    all_papers = list(db.papers.values())
    all_uids = sorted(db.users.keys())
    post_templates = [
        ("Literature Review Notes: {title}", "Colleagues in {dept} reviewing '{title}' ({year}, DOI: {doi}). Key takeaway: strong empirical baseline for our upcoming semester experiments."),
        ("Methodology Discussion on {topic}: Insights from {author0}", "Breaking down the experimental pipeline reported in '{title}'. Interested to hear how {dept} labs handle reproducibility across noisy benchmarks."),
        ("Seminar Reading Thread: {title}", "Sharing annotated figures and open-access PDF references for '{title}' ahead of our weekly {dept} reading colloquium."),
        ("Dataset & Baseline Benchmark Request ({topic})", "Comparing our internal Chanakya experiments against results published in '{title}' ({source}, {year}). Open to cross-school ablation checks."),
        ("Research Collaboration Note: Extending {topic}", "If anyone from {school} is working on {kw0} or {kw1}, let us coordinate a joint experiment inspired by '{title}'."),
    ]
    comment_templates = [
        "Very clear summary — we tested a similar {kw0} baseline last month and noticed steady gains in recall.",
        "Appreciate sharing the DOI ({doi})! Did you compare the computational cost against sparse retrieval?",
        "Great connection to our {dept} seminar series. Happy to share our evaluation notebook if helpful.",
        "Interesting observation on {kw0}; I wonder how sensitive the protocol is to smaller institutional sample sizes.",
        "Bookmarked this thread and saved the paper to our shared {school} collection for review.",
        "Could we replicate Table 2 from '{short_title}' using our Gold DuckDB benchmark split?",
        "Strong empirical grounding here — especially relevant for interdisciplinary student thesis projects.",
        "Thanks for highlighting the limitations section; cross-validation variance matters quite a bit in {topic}.",
    ]
    reply_templates = [
        "Yes! We observed <4% variance across 5-fold cross-validation using our internal DuckDB split.",
        "Good point — I will upload the updated baseline metrics to the repository thread this week.",
        "Agreed, let us sync during Friday office hours in the {dept} lab.",
        "Shared the replication config in the attached collection notes!",
    ]

    content_types = ["discussion", "publication", "project_update", "collaboration", "event"]
    db.comments = {}

    n_extra_posts = 512
    for idx in range(n_extra_posts):
        uid = all_uids[idx % len(all_uids)]
        prof = db.profiles.get(uid, {})
        author_name = prof.get("name", "Chanakya Scholar")
        author_role = prof.get("role", db.users.get(uid, {}).get("role", "student"))
        author_dept = prof.get("department", "Computer Science & Engineering")
        school = prof.get("school", "School of Engineering")

        paper = all_papers[(idx * 7) % len(all_papers)]
        p_title = (paper.get("title") or "Scholarly Preprint")[:110]
        short_title = p_title[:48]
        p_authors = paper.get("authors") or ["Collaborating Authors"]
        p_topic = paper.get("primary_topic") or (prof.get("research_interests") or ["Research Discovery"])[0]
        p_kws = list(paper.get("keywords") or prof.get("research_interests") or ["Data Mining", "Open Science"])
        kw0 = p_kws[0]
        kw1 = p_kws[1] if len(p_kws) > 1 else p_topic
        tmpl_title, tmpl_body = post_templates[idx % len(post_templates)]

        days_ago = 1 + ((idx * 184) // n_extra_posts)
        created_ts = (now - timedelta(days=days_ago, hours=(idx * 3) % 24, minutes=(idx * 11) % 60)).isoformat()

        upvoter_sample = RNG.sample(all_uids, min(len(all_uids), RNG.randint(2, 22)))
        shares_count = RNG.randint(0, 7)

        post_id = f"post-hist-{idx + 1:04d}"
        cleaned_posts[post_id] = {
            "id": post_id,
            "title": tmpl_title.format(
                title=p_title[:78],
                topic=p_topic,
                author0=p_authors[0],
            ),
            "content": tmpl_body.format(
                title=p_title,
                dept=author_dept,
                school=school,
                year=paper.get("year", 2025),
                doi=paper.get("doi") or "Open Access",
                topic=p_topic,
                source=paper.get("primary_source", "OpenAlex"),
                kw0=kw0,
                kw1=kw1,
            ),
            "author": {
                "id": uid,
                "name": author_name,
                "role": author_role,
                "department": author_dept,
                "avatar": prof.get("avatar", ""),
            },
            "author_id": uid,
            "authorName": author_name,
            "authorRole": author_role,
            "authorDept": author_dept,
            "authorAvatar": prof.get("avatar", ""),
            "school": school,
            "contentType": content_types[idx % len(content_types)],
            "attached_paper_id": paper["id"],
            "tags": list(dict.fromkeys([p_topic, kw0, kw1]))[:3],
            "upvotes": len(upvoter_sample) + RNG.randint(0, 8),
            "upvoted_by": upvoter_sample,
            "shares": shares_count,
            "comments_count": 0,
            "comments": [],
            "created_at": created_ts,
            "createdAt": created_ts,
            "verification_status": "VERIFIED_CAMPUS",
        }

        # Attach 3–4 realistic comments (plus occasional reply) per post -> ~1,780+ comments total!
        n_comms = 3 if idx % 2 == 0 else 4
        post_created_dt = datetime.fromisoformat(created_ts)
        root_count = 0
        for c_idx in range(n_comms):
            c_uid = all_uids[(idx * 5 + c_idx * 13 + 7) % len(all_uids)]
            c_prof = db.profiles.get(c_uid, {})
            c_ts = min(now, post_created_dt + timedelta(hours=2 + c_idx * 9)).isoformat()
            comm_id = f"comm-seed-{idx + 1:04d}-{c_idx + 1}"
            c_txt = comment_templates[(idx + c_idx) % len(comment_templates)].format(
                kw0=kw0,
                doi=paper.get("doi") or "arXiv",
                dept=c_prof.get("department", author_dept),
                school=c_prof.get("school", school),
                short_title=short_title,
                topic=p_topic,
            )
            db.comments[comm_id] = {
                "id": comm_id,
                "post_id": post_id,
                "content": c_txt,
                "parent_comment_id": None,
                "author": {
                    "id": c_uid,
                    "name": c_prof.get("name", "Chanakya Scholar"),
                    "role": c_prof.get("role", db.users.get(c_uid, {}).get("role", "student")),
                    "department": c_prof.get("department", "Computer Science & Engineering"),
                    "avatar": c_prof.get("avatar", ""),
                },
                "created_at": c_ts,
                "upvotes": RNG.randint(0, 5),
            }
            root_count += 1

            # Add threaded reply on every ~4th root comment
            if c_idx == 0 and idx % 3 == 0:
                r_ts = min(now, post_created_dt + timedelta(hours=6 + c_idx * 9)).isoformat()
                rep_id = f"comm-seed-{idx + 1:04d}-{c_idx + 1}-rep"
                db.comments[rep_id] = {
                    "id": rep_id,
                    "post_id": post_id,
                    "content": reply_templates[(idx + c_idx) % len(reply_templates)].format(dept=author_dept),
                    "parent_comment_id": comm_id,
                    "author": {
                        "id": uid,
                        "name": author_name,
                        "role": author_role,
                        "department": author_dept,
                        "avatar": prof.get("avatar", ""),
                    },
                    "created_at": r_ts,
                    "upvotes": RNG.randint(0, 3),
                }

        cleaned_posts[post_id]["comments_count"] = root_count

    # Also seed 2-3 comments on the 8 flagship posts so discussions start lively
    for f_idx, fid in enumerate([d["id"] for d in seed_discussions]):
        for c_idx in range(3):
            c_uid = all_uids[(f_idx * 7 + c_idx * 11 + 3) % len(all_uids)]
            c_prof = db.profiles.get(c_uid, {})
            comm_id = f"comm-flag-{f_idx + 1:02d}-{c_idx + 1}"
            db.comments[comm_id] = {
                "id": comm_id,
                "post_id": fid,
                "content": comment_templates[(f_idx + c_idx) % len(comment_templates)].format(
                    kw0="Cross-School Evaluation",
                    doi="Institutional Commons",
                    dept=c_prof.get("department", "CSE"),
                    school=c_prof.get("school", "School of Engineering"),
                    short_title=cleaned_posts[fid]["title"][:45],
                    topic="Research Commons",
                ),
                "parent_comment_id": None,
                "author": {
                    "id": c_uid,
                    "name": c_prof.get("name", "Chanakya Scholar"),
                    "role": c_prof.get("role", "researcher"),
                    "department": c_prof.get("department", "Computer Science & Engineering"),
                    "avatar": c_prof.get("avatar", ""),
                },
                "created_at": (now - timedelta(hours=(f_idx + 1) * 4 + c_idx)).isoformat(),
                "upvotes": RNG.randint(1, 6),
            }
        cleaned_posts[fid]["comments_count"] = 3

    db.posts = cleaned_posts
    print(f"[CommunitySeed] Populated {len(db.posts)} posts and {len(db.comments)} comments/replies (total={len(db.posts) + len(db.comments)}).")


def _seed_saves_follows_searches(db: OperationalDatabase) -> Dict[str, List[str]]:
    """
    Seed coherent, cluster-aligned user->paper saves across 6 months (~1,050 active saves),
    mentor follow graph, and realistic 6-month search history (~450 entries in operational store).
    """
    papers_list = list(db.papers.values())
    topic_buckets = _build_topic_buckets(papers_list)

    user_saves: Dict[str, List[str]] = defaultdict(list)
    db.saves = {}
    paper_save_counts: Dict[str, int] = defaultdict(int)
    now = datetime.now(timezone.utc)

    sorted_uids = sorted(db.users.keys())
    for idx, uid in enumerate(sorted_uids):
        prof = db.profiles.get(uid, {})
        cluster = _pick_cluster_for_user(prof)
        pool = topic_buckets.get(cluster) or [p["id"] for p in papers_list]
        if len(pool) < 25:
            pool = list(dict.fromkeys(pool + topic_buckets["ai_gnn_rag"][:25]))

        # Core anchors (first 18) keep high CF + Apriori lift; additional cluster papers broaden realism
        anchor_slice = pool[: min(20, len(pool))]
        n_saves = 18 if not uid.startswith("usr-synth-") else 16
        chosen = list(anchor_slice[:4])
        rem = [pid for pid in pool[: min(45, len(pool))] if pid not in chosen]
        if len(rem) >= (n_saves - len(chosen)):
            chosen.extend(RNG.sample(rem, n_saves - len(chosen)))
        else:
            chosen.extend(rem)

        for offset, pid in enumerate(chosen):
            save_key = f"{uid}_{pid}"
            days_ago = (idx * 3 + offset * 10) % 184
            db.saves[save_key] = {
                "user_id": uid,
                "paper_id": pid,
                "saved_at": (now - timedelta(days=days_ago, hours=offset % 18)).isoformat(),
                "notes": "Core peer-reviewed paper for literature matrix." if offset == 0 else "",
            }
            user_saves[uid].append(pid)
            paper_save_counts[pid] += 1

    for pid, p in db.papers.items():
        base_interest = 3 if pid.startswith("pub-") else 0
        p["saved_by_count"] = base_interest + int(paper_save_counts.get(pid, 0))

    # Populate follows: students/researchers follow curated faculty & peer mentors
    faculty_ids = [uid for uid, u in db.users.items() if u.get("role") in ("faculty", "researcher")]
    for uid in sorted_uids:
        if faculty_ids:
            targets = [f for f in faculty_ids if f != uid]
            k = min(5, len(targets))
            db.follows[uid] = set(RNG.sample(targets, k))

    # Populate realistic search history spread across 185 days (~450 entries)
    query_bank = [
        "Retrieval-Augmented Generation",
        "Vedic Epistemology Sanskrit Ontology",
        "CRISPR-Cas9 Therapeutics",
        "Graph Neural Networks",
        "Post-Quantum Cryptography",
        "Helicase Mycobacterium Tuberculosis",
        "Public Health Governance India",
        "Differential Privacy Federated Learning",
        "Quantum Machine Learning Kernel",
        "Sustainable Urban Modeling India",
        "AlphaFold Structural Biology",
        "Financial Econometrics Time Series",
    ]
    db.search_history = []
    for i in range(450):
        uid = sorted_uids[i % len(sorted_uids)]
        days_ago = (i * 184) // 450
        db.search_history.append({
            "user_id": uid,
            "query": query_bank[i % len(query_bank)],
            "mode": ["hybrid", "semantic", "keyword"][i % 3],
            "timestamp": (now - timedelta(days=days_ago, hours=i % 20)).isoformat(),
        })

    return user_saves


def _rebuild_bronze_silver(db: OperationalDatabase):
    """Archive Bronze raw payloads & build Silver Parquet deduplicated catalog."""
    print("[Lakehouse] Saving Bronze raw catalog snapshot...")
    raw_snapshot = json.dumps(list(db.papers.values())[:60], indent=2, default=str)
    _save_bronze_raw("catalog_snapshot", "seed_v3_real", raw_snapshot)

    print("[Lakehouse] Promoting cleaned & deduplicated real records to Silver Parquet...")
    silver_res = clean_and_promote_to_silver(list(db.papers.values()))
    print(
        f"[Lakehouse] Silver complete: raw={silver_res['raw_count']}, "
        f"silver={silver_res['silver_count']}, merged={silver_res['merged_duplicates']}, "
        f"parquet={silver_res['silver_parquet']}"
    )


def _rebuild_gold_warehouse(db: OperationalDatabase):
    """
    Recreate DuckDB Star Schema with:
      - All 59 real users across conformed 6+ departments
      - All real scholarly papers (dim_paper)
      - 12,800+ save, view, search & post events spread across 185 days (~6.1 months)
      - Preserves sliding-window 30d vs prior 30d Z-score surge signals
      - Exports all 6 Gold Parquet tables
    """
    for suffix in ("", ".wal", ".tmp"):
        p = f"{settings.DUCKDB_PATH}{suffix}"
        if os.path.exists(p):
            os.remove(p)

    from warehouse.duckdb.warehouse_engine import WarehouseEngine

    wh = WarehouseEngine(db_path=settings.DUCKDB_PATH)
    wh.sync_from_repository(db)

    now = datetime.now(timezone.utc)
    user_list = [
        (uid, _resolve_dept_id(db.profiles.get(uid, {}).get("department", "Computer Science")))
        for uid in sorted(db.users.keys())
    ]
    paper_ids = list(db.papers.keys())
    search_queries = [t[0] for t in CURATED_TOPICS]

    activity_rows = []
    save_rows = []
    search_rows = []
    event_counter = 1

    # 1. Six-month deep historical span: days -185 to -61 (~6,200 save/view/search events across 4+ prior months)
    for idx in range(6200):
        uid, dept_id = user_list[(idx * 7) % len(user_list)]
        pid = paper_ids[(idx * 13) % len(paper_ids)]
        topic = CURATED_TOPICS[idx % len(CURATED_TOPICS)][0]
        evt_type = ["paper_view", "paper_view", "paper_save", "search"][idx % 4]
        days_ago = 61 + (idx * 124) // 6200
        ts = (now - timedelta(days=days_ago, hours=idx % 24, minutes=(idx * 5) % 60)).replace(tzinfo=None)
        evt_id = f"evt-6m-{event_counter:06d}"
        activity_rows.append((evt_id, uid, dept_id, pid, topic, evt_type, ts, 1))
        if evt_type == "paper_save":
            save_rows.append((f"sav-6m-{event_counter:06d}", uid, pid, ts))
        elif evt_type == "search":
            search_rows.append((f"srch-6m-{event_counter:06d}", uid, topic, ["hybrid", "semantic", "keyword"][idx % 3], 12, ts))
        event_counter += 1

    # 2. Recent 60-day calibrated sliding-window events (~6,100 save/view/search/post events)
    #    Prior window (-60..-31) vs Current window (-30..-1) preserves curated Z-score topic surges!
    for topic_name, base_mult, recent_mult in CURATED_TOPICS:
        n_base = int(260 * base_mult)
        for i in range(n_base):
            uid, dept_id = user_list[(i * 7 + event_counter) % len(user_list)]
            pid = paper_ids[(i * 11 + event_counter) % len(paper_ids)]
            days_ago = 31 + (i * 29) // max(1, n_base)
            ts = (now - timedelta(days=days_ago, hours=i % 20)).replace(tzinfo=None)
            evt_type = ["paper_view", "paper_save", "search"][i % 3]
            evt_id = f"evt-base-{event_counter:06d}"
            activity_rows.append((evt_id, uid, dept_id, pid, topic_name, evt_type, ts, 1))
            if evt_type == "paper_save":
                save_rows.append((f"sav-base-{event_counter:06d}", uid, pid, ts))
            elif evt_type == "search":
                search_rows.append((f"srch-base-{event_counter:06d}", uid, topic_name, "hybrid", 15, ts))
            event_counter += 1

        n_curr = int(260 * recent_mult)
        for i in range(n_curr):
            uid, dept_id = user_list[(i * 5 + event_counter) % len(user_list)]
            pid = paper_ids[(i * 13 + event_counter) % len(paper_ids)]
            days_ago = 1 + (i * 29) // max(1, n_curr)
            ts = (now - timedelta(days=days_ago, hours=i % 20)).replace(tzinfo=None)
            evt_type = ["paper_view", "paper_save", "paper_save", "search", "post_created"][i % 5]
            evt_id = f"evt-curr-{event_counter:06d}"
            activity_rows.append((evt_id, uid, dept_id, pid, topic_name, evt_type, ts, 1))
            if evt_type == "paper_save":
                save_rows.append((f"sav-curr-{event_counter:06d}", uid, pid, ts))
            elif evt_type == "search":
                search_rows.append((f"srch-curr-{event_counter:06d}", uid, topic_name, "hybrid", 18, ts))
            event_counter += 1

    # 3. Also materialize every operational save record in fact_research_activity + fact_paper_saves
    for idx, (sk, srec) in enumerate(db.saves.items()):
        uid = srec.get("user_id")
        pid = srec.get("paper_id")
        prof = db.profiles.get(uid, {})
        dept_id = _resolve_dept_id(prof.get("department", "Computer Science"))
        topic = CURATED_TOPICS[idx % len(CURATED_TOPICS)][0]
        try:
            ts = datetime.fromisoformat(srec.get("saved_at", now.isoformat())).replace(tzinfo=None)
        except Exception:
            ts = now.replace(tzinfo=None)
        activity_rows.append((f"evt-op-save-{idx:05d}", uid, dept_id, pid, topic, "paper_save", ts, 1))
        save_rows.append((f"sav-op-{idx:05d}", uid, pid, ts))

    wh.conn.execute("DELETE FROM fact_research_activity;")
    wh.conn.execute("DELETE FROM fact_paper_saves;")
    wh.conn.execute("DELETE FROM fact_search_events;")

    wh.conn.executemany(
        "INSERT OR IGNORE INTO fact_research_activity VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        activity_rows,
    )
    wh.conn.executemany(
        "INSERT OR IGNORE INTO fact_paper_saves VALUES (?, ?, ?, ?)",
        save_rows,
    )
    wh.conn.executemany(
        "INSERT OR IGNORE INTO fact_search_events VALUES (?, ?, ?, ?, ?, ?)",
        search_rows,
    )

    wh.export_lakehouse_parquet()
    dept_check = wh.get_department_rankings()
    trends_check = wh.get_sliding_window_topic_trends(window_days=30)
    span_info = wh.conn.execute(
        "SELECT MIN(event_timestamp), MAX(event_timestamp), COUNT(*) FROM fact_research_activity"
    ).fetchone()
    by_type = wh.conn.execute(
        "SELECT event_type, COUNT(*) FROM fact_research_activity GROUP BY event_type ORDER BY COUNT(*) DESC"
    ).fetchall()
    print(f"[Warehouse] Populated {span_info[2]} events from {span_info[0]} to {span_info[1]}")
    print(f"[Warehouse] Event breakdown: {by_type}")
    print(f"[Warehouse] fact_paper_saves={len(save_rows)}, fact_search_events={len(search_rows)}")
    print(f"[Warehouse] Dept rows={len(dept_check)}, Sliding topics={len(trends_check)}")


def _write_evaluation_benchmark(db: OperationalDatabase, user_saves: Dict[str, List[str]]):
    """Create comprehensive ground truth dataset over real papers for objective IR/ML/Analytics evaluation."""
    ground_truth_dir = os.path.join(settings.DATA_DIR, "ground_truth")
    os.makedirs(ground_truth_dir, exist_ok=True)
    out_path = os.path.join(ground_truth_dir, "evaluation_benchmark.json")

    papers = list(db.papers.values())

    def _find_relevant(terms: List[str], limit: int = 8) -> List[str]:
        hits = []
        for p in papers:
            txt = _paper_text(p)
            score = sum(1 for t in terms if t in txt)
            if score > 0:
                hits.append((score, int(p.get("citation_count", 0) or 0), p["id"]))
        hits.sort(reverse=True)
        return [pid for _, _, pid in hits[:limit]]

    search_queries = [
        {"id": "q-helicase", "query": "crystal structure DNA helicase PcrA", "relevant": ["pub-subramanya-nature-1996", "pub-subramanya-cell-1999"] + _find_relevant(["helicase", "dna", "crystal"], 4)},
        {"id": "q-tb-iron", "query": "Mycobacterium tuberculosis iron stress", "relevant": ["pub-kurthkoti-mbio-2017"] + _find_relevant(["mycobacterium", "tuberculosis", "iron"], 4)},
        {"id": "q-rankings", "query": "global university rankings sticky objects", "relevant": ["pub-singai-compedu-2022"] + _find_relevant(["university", "ranking", "governance"], 4)},
        {"id": "q-tdl", "query": "defect partition function commutant pairs", "relevant": ["pub-jatkar-mpla-2022"] + _find_relevant(["conformal", "defect", "partition"], 4)},
        {"id": "q-sanskrit", "query": "sanskrit natural language processing panini ontology", "relevant": _find_relevant(["sanskrit", "panini", "ontology"], 8)},
        {"id": "q-rag", "query": "retrieval augmented generation llm grounding", "relevant": _find_relevant(["retrieval", "augmented", "language model"], 8)},
        {"id": "q-privacy", "query": "federated differential privacy healthcare", "relevant": _find_relevant(["federated", "privacy", "differential"], 8)},
        {"id": "q-crispr", "query": "crispr gene editing therapeutics", "relevant": _find_relevant(["crispr", "genomic", "gene editing"], 8)},
        {"id": "q-quantum", "query": "quantum machine learning kernel classification", "relevant": _find_relevant(["quantum", "kernel"], 8)},
        {"id": "q-urban", "query": "sustainable urban climate agriculture econometrics", "relevant": _find_relevant(["urban", "sustainable", "climate"], 8)},
    ]

    for q in search_queries:
        seen = []
        for pid in q["relevant"]:
            if pid in db.papers and pid not in seen:
                seen.append(pid)
        q["relevant"] = seen

    # Isolated MinHash+LSH duplicate resolution benchmark
    duplicate_records = []
    true_duplicate_pairs = []
    base_samples = [
        ("dup-bench-01", "Crystal structure of a DExH box DNA helicase", "10.1038/384379a0", "arXiv", "", "arXiv Preprint: crystal structure DExH helicase"),
        ("dup-bench-02", "Ontological Mapping of Ancient Sanskrit Texts Using Modern Transformers", "", "arXiv", "10.1145/3601234", "Transformer ontology alignment for Sanskrit corpora"),
        ("dup-bench-03", "Quantum Kernel Methods for High-Dimensional Genomic Classification", "10.48550/arXiv.2501.00412", "arXiv", "10.1109/TNNLS.2025.00412", "Quantum kernels applied to genomic sequences"),
        ("dup-bench-04", "Privacy-Preserving Federated Graph Neural Networks for Clinical Records", "", "arXiv", "10.1016/j.jbi.2025.104512", "Federated GNN architecture with differential privacy"),
        ("dup-bench-05", "Post-Quantum Lattice Key Encapsulation on Low-Power IoT Nodes", "10.48550/arXiv.2411.09123", "arXiv", "10.1109/TC.2025.09123", "Efficient ML-KEM hardware benchmarks"),
        ("dup-bench-06", "CRISPR-Cas9 Off-Target Prediction via Attention Convolutions", "", "arXiv", "10.1093/nar/gkaf018", "Sequence attention predictor for Cas9 cleavage"),
        ("dup-bench-07", "Retrieval-Augmented Generation with Citation PageRank Filtering", "", "arXiv", "10.18653/v1/2025.acl-long.44", "Citation authority re-ranking for RAG"),
        ("dup-bench-08", "Rural Agro-Econometric Yield Modeling under Monsoon Variability", "", "OpenAlex", "10.1016/j.agsy.2025.103981", "Panel regression for district crop yields"),
        ("dup-bench-09", "Topological Defect Lines in Two-Dimensional Conformal Field Theories", "10.1142/S0217732322501930", "arXiv", "10.1142/S0217732322501930", "Defect partition functions and modular invariance"),
        ("dup-bench-10", "Mycobacterium Tuberculosis Iron Homeostasis and Oxidative Defense", "", "arXiv", "10.1128/mBio.01092-17", "Iron regulatory pathways during infection"),
    ]
    for bid, title, doi_a, src_a, doi_b, title_note in base_samples:
        id_a = f"{bid}a"
        id_b = f"{bid}b"
        variant_title = f"{title} [Preprint]" if doi_a == doi_b else f"{title} (Working Version)"
        duplicate_records.append({
            "id": id_a, "title": title, "abstract": title_note, "doi": doi_a,
            "primary_source": src_a, "sources": [src_a], "year": 2025, "citation_count": 12
        })
        duplicate_records.append({
            "id": id_b, "title": variant_title, "abstract": title_note, "doi": doi_b,
            "primary_source": "OpenAlex", "sources": ["OpenAlex"], "year": 2025, "citation_count": 28
        })
        true_duplicate_pairs.append(sorted([id_a, id_b]))

    distractors = [
        ("neg-bench-01", "Ontological Mapping of Ancient Sanskrit Texts Using Modern Transformers (Study 1: Syntax)", "10.1000/neg.001", "Study 1 examines Paninian syntax trees."),
        ("neg-bench-02", "Ontological Mapping of Ancient Sanskrit Texts Using Modern Transformers (Study 2: Semantics)", "10.1000/neg.002", "Study 2 models Nyaya epistemic logic."),
        ("neg-bench-03", "Graph Neural Networks for Molecular Docking Affinity Prediction", "10.1000/neg.003", "Predicting ligand binding free energy with equivariant GNNs."),
        ("neg-bench-04", "Variational Quantum Eigensolvers for Small Peptide Folding", "10.1000/neg.004", "Hybrid quantum-classical peptide conformation optimization."),
        ("neg-bench-05", "Zero-Knowledge Proofs for Verifiable Academic Credential Ledgers", "10.1000/neg.005", "zk-SNARK verification protocols for university transcripts."),
        ("neg-bench-06", "Public Health Surveillance Dashboards Using Wastewater Metagenomics", "10.1000/neg.006", "Pathogen lineage tracking across municipal sewersheds."),
        ("neg-bench-07", "Urban Heat Island Mitigation via Permeable Pavement Materials", "10.1000/neg.007", "Thermal albedo measurements across Bengaluru wards."),
        ("neg-bench-08", "Epigenetic Chromatin Accessibility Changes During T-Cell Exhaustion", "10.1000/neg.008", "ATAC-seq profiling in chronic viral models."),
        ("neg-bench-09", "Sparse Mixture-of-Experts Pretraining for Low-Resource Indic Languages", "10.1000/neg.009", "Routing efficiency across 14 billion tokens of Kannada and Sanskrit."),
        ("neg-bench-10", "Microfinance Credit Default Forecasting via Temporal Attention", "10.1000/neg.010", "Longitudinal borrower risk scoring in rural cooperatives."),
    ]
    for did, title, doi, abs_txt in distractors:
        duplicate_records.append({
            "id": did, "title": title, "abstract": abs_txt, "doi": doi,
            "primary_source": "Crossref", "sources": ["Crossref"], "year": 2025, "citation_count": 9
        })

    rec_holdouts = []
    for uid, saved_ids in sorted(user_saves.items()):
        if len(saved_ids) >= 8 and uid.startswith("usr-") and not uid.startswith("usr-synth-"):
            train_ids = saved_ids[:-3]
            holdout_ids = saved_ids[-3:]
            rec_holdouts.append({"user_id": uid, "train_paper_ids": train_ids, "holdout_paper_ids": holdout_ids})
        if len(rec_holdouts) >= 12:
            break

    now = datetime.now(timezone.utc)
    spam_eval_posts = [
        *[
            {"id": f"eval-spam-b1-{i}", "author_id": "eval-spammer-burst", "authorName": "Spam Bot Alpha",
             "title": f"Urgent publication offer #{i}", "content": "Publish SCI paper in 24h guaranteed",
             "tags": ["AI"], "created_at": (now - timedelta(minutes=10 - i)).isoformat()}
            for i in range(6)
        ],
        {"id": "eval-spam-kw-1", "author_id": "eval-spammer-kw1", "authorName": "Crypto Promo",
         "title": "Free Crypto Airdrop Bonus Click Here", "content": "Visit telegram now to claim guaranteed crypto",
         "tags": ["Crypto"], "created_at": now.isoformat()},
        {"id": "eval-spam-kw-2", "author_id": "eval-spammer-kw2", "authorName": "Essay Mill",
         "title": "Buy Thesis Fast Guaranteed Publication", "content": "Contact whatsapp essay mill 100% pass",
         "tags": ["Thesis"], "created_at": now.isoformat()},
        {"id": "eval-spam-b2-0", "author_id": "eval-spammer-dupbot", "authorName": "Mirror Bot",
         "title": "Win Cash Prize Research Grant", "content": "Free money lottery grant click link now",
         "tags": ["Grant"], "created_at": now.isoformat()},
        {"id": "eval-benign-1", "author_id": "eval-scholar-1", "authorName": "Prof. Subramanya",
         "title": "Crystal structure helicase seminar", "content": "Department colloquium tomorrow at 4pm.",
         "tags": ["Biology"], "created_at": now.isoformat()},
        {"id": "eval-benign-2", "author_id": "eval-scholar-2", "authorName": "Dr. Shobana Nair",
         "title": "Federated GNN benchmark dataset released", "content": "Code and split indices available on GitHub.",
         "tags": ["AI"], "created_at": now.isoformat()},
        {"id": "eval-benign-3", "author_id": "eval-scholar-3", "authorName": "Aarav Sharma",
         "title": "Reading group notes on Lattice Cryptography", "content": "Proof sketch for ML-KEM security reduction.",
         "tags": ["Cryptography"], "created_at": now.isoformat()},
        {"id": "eval-benign-4", "author_id": "eval-scholar-4", "authorName": "Ananya Iyer",
         "title": "Karnataka Agro-Econometric Panel", "content": "Cleaned yield series for 30 districts.",
         "tags": ["Economics"], "created_at": now.isoformat()},
    ]

    benchmark = {
        "generated_at": now.isoformat(),
        "corpus_size": len(db.papers),
        "search_queries": search_queries,
        "duplicate_benchmark": {
            "records": duplicate_records,
            "true_duplicate_pairs": true_duplicate_pairs,
        },
        "recommendation_holdouts": rec_holdouts,
        "anomaly_and_trend_benchmark": {
            "posts": spam_eval_posts,
            "true_spam_actors": [
                "eval-spammer-burst",
                "eval-spammer-kw1",
                "eval-spammer-kw2",
                "eval-spammer-dupbot",
            ],
            "true_benign_actors": [
                "eval-scholar-1",
                "eval-scholar-2",
                "eval-scholar-3",
                "eval-scholar-4",
            ],
            "true_spike_topics": [t[0] for t in CURATED_TOPICS if t[2] >= 2.0],
        },
    }

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(benchmark, f, indent=2)
    print(f"[GroundTruth] Wrote evaluation benchmark -> {out_path}")


def main():
    db = OperationalDatabase()
    _ingest_real_papers(db)
    _seed_posts_and_comments(db)
    user_saves = _seed_saves_follows_searches(db)
    db.save()
    print(
        f"[Seed] Saved operational_store: papers={len(db.papers)}, users={len(db.users)}, "
        f"saves={len(db.saves)}, posts={len(db.posts)}, comments={len(db.comments)}, follows={len(db.follows)}"
    )
    _rebuild_bronze_silver(db)
    _rebuild_gold_warehouse(db)
    _write_evaluation_benchmark(db, user_saves)


if __name__ == "__main__":
    main()
