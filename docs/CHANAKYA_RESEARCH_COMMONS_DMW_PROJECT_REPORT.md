<!-- Formatting Specification for A4 University Project Report Export:
     Page Size: A4 (210mm x 297mm) | Body Font: Times New Roman, 12pt
     Headings: Times New Roman Bold 14pt-16pt | Line Spacing: 1.5 | Alignment: Justified -->

<div align="center">

# CHANAKYA UNIVERSITY
### SCHOOL OF ENGINEERING
**DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING**  
*(Chanakya University Global Campus, NH–648, Haraluru–Polanahalli, Devanahalli, Bengaluru – 562165)*

---

**A MINI-PROJECT REPORT**  
**ON**

# "Chanakya Research Commons – Intelligent Research Discovery and Analytics Platform"

*Submitted in partial fulfillment of the requirements for the award of the degree of*

**BACHELOR OF TECHNOLOGY**  
**IN**  
**COMPUTER SCIENCE AND ENGINEERING**

**Course:** Data Mining and Data Warehousing (V Semester)  
**Academic Year:** 2026–2027  
**Maximum Marks:** 100

**Submitted By:**

| S. No. | Student Name | Registration Number |
| :---: | :--- | :--- |
| 1 | `[TO BE PROVIDED]` | `[TO BE PROVIDED]` |
| 2 | `[TO BE PROVIDED]` | `[TO BE PROVIDED]` |
| 3 | `[TO BE PROVIDED]` | `[TO BE PROVIDED]` |
| 4 | `[TO BE PROVIDED]` | `[TO BE PROVIDED]` |

**Under the Guidance of:**  
`[TO BE PROVIDED]`  
*Department of Computer Science and Engineering*  
*School of Engineering, Chanakya University, Bengaluru*

**Date of Submission:** 28 November 2026

</div>

---

# Acknowledgement

We express our sincere gratitude to **Chanakya University, Bengaluru**—established under the Chanakya University Act, 2021 (Karnataka Act No. 24 of 2021)—and its academic leadership, **Dr. S. Somanath** (Chancellor), **Prof. Yashavantha Dongre** (Vice-Chancellor), and **Prof. H. S. Subramanya** (Pro Vice-Chancellor and Dean, School of Biosciences), for cultivating an interdisciplinary research environment spanning engineering, biosciences, management, law, and Indian knowledge systems.

We extend our heartfelt thanks to **Prof. Shobana Padmanabhan** (Director of Academics, School of Engineering) and our course instructor and project guide **`[TO BE PROVIDED]`** for their technical supervision, critical review of our dimensional star schema models, and continuous guidance on empirical information retrieval evaluation. We also acknowledge the open-source developer communities behind DuckDB, Apache Parquet, FastAPI, PostgreSQL with `pgvector`, scikit-learn, and NetworkX, whose foundational tools enabled rapid prototyping and rigorous quantitative benchmarking throughout this V Semester Data Mining and Data Warehousing mini-project. Finally, we thank our classmates and families for their encouragement and constructive feedback during iterative system testing.

---

# Abstract

Multidisciplinary universities generate diverse scholarly artifacts spanning external open-access publications, preprints, institutional announcements, faculty directories, academic discussions, and member engagement logs. Because these knowledge streams typically remain fragmented across external repositories (arXiv, OpenAlex, Semantic Scholar) and isolated departmental bookmarks, scholars lack unified discovery and institutional administrators lack quantitative visibility into emerging topics and cross-school collaboration. **Chanakya Research Commons** addresses these challenges through an end-to-end **Data Warehousing (OLAP)** and **Data Mining** platform designed for Chanakya University's six constituent academic schools and nine required functional subsystems (`F1`–`F9`).

The implemented system separates high-concurrency **Online Transaction Processing (OLTP)** persistence—modeled in a 19-table **Supabase PostgreSQL (`pgvector`)** SQL migration schema and executed locally with an ACID JSON operational repository (`operational_store.json`, 1.03 MB)—from embedded columnar **Online Analytical Processing (OLAP)** driven by **DuckDB** (`warehouse.duckdb`, 2.63 MB) and Snappy-compressed **Apache Parquet** tables structured under a conceptual **Bronze–Silver–Gold Medallion Lakehouse**. A dual-track ingestion architecture unifies live **WordPress REST API** polling from the official university portal (`https://chanakyauniversity.edu.in/wp-json/wp/v2/posts`) with canonical scholarly metadata (`514` papers, `52` profiles across `6` schools and `21` departments, `20` verified faculty profiles, `30` live university announcements, and `10,000` warehouse activity rows).

Over this curated warehouse, four active data mining modules operate: (1) a four-panel **Hybrid Search Engine** combining normalized lexical term coverage, token-set cosine similarity, citation weighting, and recency scaling across external papers, university library entries, scholars, and posts; (2) a **Recommender Engine** executing content-based literature matching, intra- and cross-school collaborator matchmaking, and item-item co-save frequency mining; (3) a **Trend and Anomaly Detector** computing percentage growth velocity, Poisson-approximated Z-score topic spikes, and flagged burst logs (`SPAM_BURST`, `ANOMALOUS_SEARCH_VOLUME`, `DUPLICATE_PAPER_CLUSTER`); and (4) a citation-grounded **Retrieval-Augmented Generation (RAG)** assistant anchored to sliced abstract passages. Empirical evaluation confirms mean DuckDB OLAP query latencies of **1.30–4.85 ms** across 10,000 rows and unified search latencies of **6.72–10.83 ms** (`P@5 = 1.000`, `MRR = 1.000`, `nDCG@10 = 1.000` on canonical topic queries, dropping transparently to `nDCG@10 = 0.361–0.410` under vocabulary-mismatch queries due to unpopulated neural embeddings and source-filter exclusions). Both automated regression suites—**15/15 backend pytest integration tests** and **16/16 frontend Vitest unit tests**—pass without errors.

---

# Table of Contents

| Report Section | Page |
| :--- | :---: |
| Title Page | 1 |
| Acknowledgement | 2 |
| Abstract | 3 |
| Table of Contents | 5 |
| Introduction | 7 |
| Problem Statement | 8 |
| Objectives | 8 |
| Existing System | 9 |
| Proposed System | 10 |
| System Requirements | 11 |
| Methodology and Design | 13 |
| System Architecture | 15 |
| Database Design | 17 |
| Data Warehouse Design | 20 |
| Data Collection and Integration | 25 |
| ETL/ELT Pipeline | 27 |
| Data Preprocessing and Transformation | 28 |
| Data Mining Techniques and Algorithms | 32 |
| Implementation | 39 |
| Results and Discussion | 42 |
| Testing and Validation | 48 |
| Conclusion | 50 |
| Future Enhancements | 50 |
| References | 52 |
| Appendices (Appendix A – Appendix F) | 54 |

### List of Figures

| Figure | Description | Page |
| :--- | :--- | :---: |
| **Figure 1** | Overall Eight-Layer System Architecture of Chanakya Research Commons | 15 |
| **Figure 2** | Containerized & Cloud-Hybrid Deployment Topology (`docker-compose.yml`) | 16 |
| **Figure 3** | Operational PostgreSQL Entity-Relationship Diagram (Platform & Official Tables) | 17 |
| **Figure 4** | Analytical Data Warehouse Star Schema (`warehouse.duckdb` Model) | 21 |
| **Figure 5** | Bronze–Silver–Gold Medallion Lakehouse Storage Topology | 24 |
| **Figure 6** | Multi-Source Data Collection & Integration Flow | 26 |
| **Figure 7** | End-to-End Twelve-Stage ETL/ELT Pipeline & Fault Resilience | 27 |
| **Figure 8** | Multi-Stage Duplicate Detection & Entity Resolution Workflow | 30 |
| **Figure 9** | Integrated Data Mining Pipeline & Feature Transformation Flow | 32 |
| **Figure 10** | Four-Panel Hybrid Search Ranking & Cache Architecture (`HybridSearchEngine`) | 33 |
| **Figure 11** | Multi-Strategy Recommendation & Co-Save Mining (`RecommenderEngine`) | 34 |
| **Figure 12** | Topic Velocity Z-Score Spike Pipeline & Department Co-Occurrence Topology | 37 |
| **Figure 13** | Citation-Grounded RAG Assistant Architecture (`ResearchAssistantRAG`) | 38 |
| **Figure 14** | Measured DuckDB OLAP Latencies (5-Run Mean/Min) & Department Activity Volume | 44 |
| **Figure 15** | Information Retrieval Benchmark (Canonical vs. Hard Queries) & Topic Z-Scores | 45 |

### List of Tables

| Table | Description | Page |
| :--- | :--- | :---: |
| **Table 1** | Comparison of Fragmented University Silos vs. Chanakya Research Commons | 10 |
| **Table 2** | Mapping of Problem Statement Subsystems (`F1`–`F9`) to Code Modules | 12 |
| **Table 3** | Hardware, Software, and Runtime Stack Specifications | 13 |
| **Table 4** | Eight-Layer Architecture Mapping Across Implemented Codebase Files | 16 |
| **Table 5** | Implemented Operational Store vs. Analytical DuckDB Warehouse Comparison | 20 |
| **Table 6** | Fact and Dimension Grain Definitions: Implemented vs. Proposed Tables | 22 |
| **Table 7** | Slowly Changing Dimension (SCD) Policy Specification | 23 |
| **Table 8** | Feature Engineering Transformations Across Active Mining Engines | 32 |
| **Table 9** | Algorithm Implementation Status, Complexity, and Verification Matrix | 39 |
| **Table 10** | Verified Dataset Inventory vs. Problem Statement Targets | 42 |
| **Table 11** | Data Quality Completeness & Duplicate Audit on 514 Canonical Papers | 43 |
| **Table 12** | Measured DuckDB Warehouse Query Latencies (5-Run Benchmark) | 43 |
| **Table 13** | Measured Search Latency & IR Effectiveness (Canonical & Hard Queries) | 45 |
| **Table 14** | Measured Topic Velocity, Growth Percentage & Z-Score Spike Outputs | 47 |
| **Table 15** | Architectural Discrepancy & Implementation Gap Audit Matrix | 48 |
| **Table 16** | Backend Pytest (15/15) & Frontend Vitest (16/16) Validation Summary | 49 |

---

# Introduction

Modern academic institutions rely heavily on structured literature discovery, cross-departmental intellectual exchange, and longitudinal analytics to guide scholarly productivity. Operational campus applications, however, are traditionally built solely around Online Transaction Processing (OLTP)—recording discrete mutations such as user logins, single post insertions, and personal bookmark toggles. While OLTP databases enforce Atomicity, Consistency, Isolation, and Durability (ACID), normalized row-oriented schemas are inefficient when executing cross-corpus analytical aggregations, co-occurrence collaboration matrices, or multi-panel similarity ranking. **Data Warehousing** resolves this limitation by integrating operational transactions and heterogeneous external scholarly feeds into an analysis-ready dimensional store modeled around facts and dimensions, complemented by **Medallion Lakehouse** tiers (Bronze, Silver, Gold) stored in columnar **Apache Parquet** formats [1], [2]. **Data Mining** then operates over those curated repositories to extract latent patterns—powering hybrid search ranking, personalized recommendations, association rule discovery, topic burst detection, and retrieval-augmented question answering [3].

**Chanakya University, Bengaluru** (established under Karnataka Act No. 24 of 2021) spans six constituent academic schools: the School of Mathematics and Natural Sciences, School of Biosciences, School of Engineering, School of Management Sciences, School of Law, Governance and Public Policy, and School of Arts, Humanities and Social Sciences, alongside eight specialized Centres of Excellence and Chairs. Faculty members, postdoctoral researchers, and students investigate areas ranging from structural crystallography and mycobacterial host-pathogen dynamics to quantum machine learning, algorithmic governance, and Sanskrit natural language processing.

To unify fragmented academic discovery across these six schools, the V Semester **Data Mining and Data Warehousing** problem statement specifies **Chanakya Research Commons**: an institutional web platform integrating user roles (`F1`), academic discussions (`F2`), shared libraries (`F3`), external scholarly and university ingestion (`F4`), unified four-panel search (`F5`), intelligent recommendations (`F6`), trend and anomaly monitoring (`F7`), a citation-grounded research assistant (`F8`), and administrative institutional analytics (`F9`). This project report documents the complete architecture, database and star-schema design, ETL/ELT ingestion workflows, implemented data mining algorithms, empirical evaluations, automated test suites, and transparent architectural gap audit observed directly in the constructed codebase.

---

# Problem Statement

At a multidisciplinary university, research awareness and scholarly artifacts are dispersed across isolated personal environments and incompatible external archives. External providers such as **arXiv**, **OpenAlex**, **Semantic Scholar**, and **Crossref RSS** expose overlapping paper metadata under divergent identifiers (`DOI` vs. `arXiv ID`), inconsistent author name formatting (e.g., `"Prof. K. R. Sreenivasan"` vs. `"K. R. Sreenivasan"`), and duplicate preprint/published editions. Simultaneously, internal university communications—student project threads, faculty announcements, and reading collections—reside in disconnected silos, leaving researchers unaware that colleagues in an adjacent department have already curated relevant literature or examined identical research questions.

As formally stated in the course assessment specification, the engineering mandate is to **design, build, and evaluate Chanakya Research Commons** such that:

1. University members across four tracks (**Student**, **Faculty**, **Researcher**, **Administrator**) can register, curate academic profiles, publish tagged discussions, maintain personal collections, and deposit papers into a shared university library (`F1`–`F3`).
2. External scholarly sources and official institutional university feeds are ingested, preserved cleanly, deduplicated, and integrated into analysis-ready storage (`F4`).
3. A single unified query interface returns four synchronized panels in one view: external scholarly articles, Chanakya library items, matching university researchers, and relevant discussions (`F5`).
4. Underlying **Data Warehousing** (`Bronze`–`Silver`–`Gold`, dimensional star schema, columnar analytics) and **Data Mining** pipelines power ranking, recommendations, trend/anomaly detection, and citation-grounded question answering (`F6`–`F9`), evaluated rigorously with quantitative metrics rather than qualitative demonstrations alone.

---

# Objectives

In direct alignment with the mini-project specification, this project establishes five measurable engineering objectives:

1. **Full-Stack Role-Aware Web Platform (`F1`–`F3`):** Construct a functional React 18 + FastAPI web application supporting four authenticated roles, academic profiles, discussion feeds with nested comments and multi-photo R2/disk storage, personal collections, and a shared university catalog while keeping official public faculty directories isolated from automatic login account creation.
2. **Unified OLTP and OLAP Data Layer (`F4`, `F9`):** Design and implement a decoupled persistence architecture pairing a normalized relational schema (Supabase PostgreSQL + local ACID JSON store) with an analytical **DuckDB** star schema and Snappy-compressed **Apache Parquet** Gold tables staged conceptually across Bronze, Silver, and Gold tiers.
3. **Institutional & Scholarly ETL/ELT Integration:** Build automated and batch synchronization pipelines integrating verified official Chanakya University structures (leadership, 6 schools, 21 departments, 26 programmes, 8 centres, 20 faculty profiles, and live WordPress news) alongside a 514-paper canonical scholarly corpus with full provenance fields (`source_url`, `verification_status`, `last_verified_at`).
4. **Integrated Data Mining Engines (`F5`–`F8`):** Implement operational modules inside the running FastAPI backend for multi-panel hybrid retrieval (`HybridSearchEngine`), content-based/collaborative/co-save recommendation (`RecommenderEngine`), statistical topic velocity and moderation anomaly flagging (`TrendAndSpamDetector`), and citation-grounded abstract question answering (`ResearchAssistantRAG`), while architecturally specifying advanced clustering, MinHash/LSH, and PageRank extensions.
5. **Empirical Quantitative Evaluation & Audit:** Benchmark DuckDB OLAP latencies, Information Retrieval relevance (`Precision@K`, `Recall@K`, `MRR`, `nDCG@10`) on both canonical and vocabulary-mismatch queries, trend Z-scores, and end-to-end automated `pytest`/`Vitest` test suites, honestly distinguishing active runtime implementations from proposed extensions.

---

# Existing System

Prior to Chanakya Research Commons, literature management and institutional research tracking across academic departments relied on disconnected general-purpose tools and static websites. Researchers query Google Scholar, arXiv, or PubMed individually inside personal browser tabs, save PDFs to unindexed local folders, and coordinate lab reading lists via ad-hoc chat groups or spreadsheets. Similarly, institutional university happenings, school announcements, and faculty publications appear across static CMS pages without programmatic search fusion, author-topic co-occurrence graphs, or longitudinal analytics.

| Evaluation Dimension | Existing Fragmented Workflow | Proposed Chanakya Research Commons |
| :--- | :--- | :--- |
| **Search & Discovery** | Separate searches across arXiv, OpenAlex, Semantic Scholar, and internal sites | Single unified 4-panel query returning external papers, library works, scholars, and discussions |
| **Duplicate Resolution** | Manual identification of identical preprints and journal DOIs across portals | Automated exact DOI / URL collision deduplication (`papers.py`, `official_sync_service.py`) + MinHash/LSH design |
| **Institutional Memory** | Private bookmarks lost when cohorts graduate | Shared university library (`db.saves`, `collections`), persistent notes, and DuckDB historical event logs |
| **Topic & Trend Visibility** | Lagging manual spreadsheet counts across annual reviews | Sub-5 ms DuckDB `GROUP BY` school/topic aggregations + Z-score spike indicators (`ACCELERATING` vs. `STEADY`) |
| **Official Portal Integration** | Stale manual announcements requiring developer edits | Non-blocking 15-minute background WordPress REST API sync with local photo caching and provenance verification |

*Table 1: Comparison of Fragmented University Silos vs. Chanakya Research Commons.*

The limitations of existing ad-hoc workflows center on four technical deficiencies: zero cross-source entity resolution causing redundant duplicate listings; absence of unified behavioral telemetry preventing co-save association discovery (`"members who saved X also saved Y"`); lack of dimensional modeling preventing rapid OLAP slice/dice across academic schools; and manual content monitoring incapable of surfacing sudden topic bursts or abnormal crawler/spam bursts.

---

# Proposed System

**Chanakya Research Commons** resolves these fragmentation gaps through a modular, decoupled dual-engine architecture specifically separating OLTP application mutations from vectorized DuckDB analytical processing and Python data mining pipelines. All user-facing workflows across `F1`–`F9` communicate over standardized REST JSON contracts exposed by a **FastAPI** backend (`http://localhost:8000/api/v1/*`) paired with a **React 18 + TypeScript + Recharts** single-page application (`http://localhost:3000`).

Internally, the system maintains **Operational Database Isolation** via `OperationalDatabase` (`backend/app/infrastructure/database/repository.py`), which persists mutable records atomically in `backend/data/operational_store.json` while supporting asynchronous REST replication to a **Supabase PostgreSQL (`pgvector`)** cloud instance defined across two SQL schema migrations (`supabase/migrations/`). Analytical workloads—such as departmental event velocity, top engaged topics, pairwise cross-department collaboration matrices, and Snappy Parquet exports—route exclusively to `WarehouseEngine` (`backend/warehouse/duckdb/warehouse_engine.py`) backed by **DuckDB** (`backend/data/warehouse.duckdb`). Graceful degradation adapters wrap both **Upstash Serverless Redis** (`UpstashCache` with 300–600s in-memory TTL fallback) and **Cloudflare R2** object storage (`CloudflareR2Storage` using Boto3 S3 with local filesystem fallback under `/storage/local/`), guaranteeing zero-cost local reproducibility alongside cloud production readiness.

---

# System Requirements

### 1.1 Functional Requirements (`F1`–`F9` Subsystems)

The problem statement mandates nine cohesive functional subsystems: four ingestion/collection subsystems (`F1`–`F4`) and five discovery, intelligence, and analytical consumption subsystems (`F5`–`F9`). Table 2 maps each required subsystem directly to its verified workspace modules and distinguishes live runtime behavior from architectural design scope.

| Subsystem | Functional Specification | Implemented Modules | Implementation Status & Scope Note |
| :--- | :------------------- | :------------------- | :---------------------------------- |
| **F1: Accounts & Profiles** | 4 roles (`student`, `faculty`, `researcher`, `admin`), profiles, follow graph, admin controls | `auth.py`, `users.py`, `permissions.py`, `security.py`, `ProfilePhotoEditModal.tsx` | **Active:** Salted PBKDF2, HS256 JWT, avatar + 400px thumb, cascade `delete_user()`. 20 public `faculty_profiles` isolated from logins. Dev fallback defaults headerless calls to `usr-student-001`. |
| **F2: Posts & Discussions** | Tagged posts, paper/link attachments, multi-photo upload, nested comments, upvotes, abuse flags | `posts.py`, `r2_storage.py`, `PostCard.tsx`, `PostImageGallery.tsx` | **Active:** Multi-image upload (JPG/PNG/WebP/GIF ≤ 10 MB), Pillow validation, R2/local cleanup on post delete, nested replies, reporting to `moderation_flags`. |
| **F3: Shared Library** | Save/unsave items, personal collections (public/private), import via DOI/arXiv ID | `papers.py`, `library.py`, `LibraryHomePage.tsx`, `LibraryActionPages.tsx` | **Active:** 514 indexed papers, collections, save toggles. After official purge, `db.saves` holds 1 active JSON save vs. 1,947 historical saves in DuckDB. |
| **F4: External Ingestion** | Scholarly metadata & university feeds, preserve raw payloads, incremental batch sync | `official_sync_service.py`, `import_chanakya_official.py`, `papers.py` (`/import`) | **Active (WP & DOI):** 900s daemon syncs `chanakyauniversity.edu.in` WordPress REST & caches images; 514-paper corpus pre-seeded via script rather than live arXiv cron crawlers. |
| **F5: Unified Search** | Single query returning 4 panels (`external_papers`, `university_library`, `members`, `posts`) | `hybrid_search.py`, `search.py`, `UnifiedSearchPage.tsx` | **Active (Token Fusion):** 4-panel weighted scoring + 300s Redis cache. PostgreSQL `pgvector` HNSW SQL defined in DDL; Python uses token cosine (`embedding = 0` in JSON). |
| **F6: Recommendations** | Papers to read, peer collaborators, "members who saved also saved", cold-start defaults | `recommender.py`, `recommendations.py`, `RecommendationsPage.tsx` | **Active:** Interest overlap + citation prior (`recommend_papers`), cross-school affinity (`recommend_collaborators`), pairwise co-save count (`get_also_saved`). |
| **F7: Trends & Monitoring** | Trending topics over recent window, spike alerts, admin spam/anomaly review queue | `trend_detector.py`, `trends.py`, `TrendsPage.tsx`, `AdminManagementPages.tsx` | **Active (Baseline Windows):** Computes growth % & Z-score (`Z > 2.0`) + serves `SPAM_BURST`, `ANOMALOUS_SEARCH_VOLUME`, `DUPLICATE_PAPER_CLUSTER` queue over baseline topic counts. |
| **F8: Research Assistant** | Plain-language Q&A grounded in retrieved corpus passages with numbered citations | `research_assistant.py`, `assistant.py`, `ResearchAssistantPage.tsx` | **Active:** Keyword abstract scoring, top-3 paper selection, 2-sentence snippet slicing, `[1]`–`[3]` citations + token counts using extractive template synthesis. |
| **F9: Institutional Analytics** | Department rankings, cross-school collaboration matrix, top topics, CSV/Parquet export | `warehouse_engine.py`, `analytics.py`, `AdminDashboard.tsx` | **Active (DuckDB):** Star schema queries over 10,000 fact rows + Snappy Parquet Gold exports. `dim_department` (`school-*`) vs. `fact_research_activity` (`dept-*`) key mismatch noted. |

*Table 2: Mapping of Problem Statement Subsystems (`F1`–`F9`) to Implemented Code Modules.*

### 1.2 Non-Functional Requirements

- **Analytical & Search Latency:** Columnar DuckDB OLAP aggregations over 10,000+ activity rows must complete in under 25 ms locally, and unified 4-panel hybrid searches across 500+ papers must resolve in under 50 ms uncached (sub-5 ms on Redis cache hit).
- **Resilience & Offline Reproducibility:** Unavailability of external cloud credentials (Supabase, Upstash Redis, Cloudflare R2) must trigger deterministic local fallbacks (`operational_store.json`, in-memory TTL cache, and `/storage/local/` filesystem storage) so local university evaluation runs identically offline.
- **Data Provenance & Security:** Official institutional entities must carry `source_url`, `verification_status`, and `last_verified_at`; passwords must use salted PBKDF2-HMAC-SHA256 (100,000 rounds); binary photo uploads must enforce MIME allow-lists, ≤ 10 MB ceilings, and Pillow bitstream verification (`im.verify()`); and transient HTTP failures during external sync must never purge previously verified institutional records.

### 1.3 Hardware, Software, and External Interface Specifications

| Layer / Resource | Development & Evaluation Runtime (Verified) | Containerized / Production Specification |
| :--- | :--- | :--- |
| **Hardware Platform** | Apple Silicon ARM64 / x86_64 CPU, 8+ GB RAM, 10 GB SSD | 8+ vCPU Server (AVX2/NEON SIMD), 32 GB RAM, NVMe + R2 Bucket |
| **Backend Runtime** | Python 3.14.6 (`.venv`), FastAPI >= 0.115.0, Uvicorn ASGI | Containerized Python + Gunicorn/Uvicorn workers (`docker-compose.yml`) |
| **Warehouse & Mining Stack** | DuckDB >= 1.0.0, PyArrow >= 17.0.0, Pandas >= 2.2.0, NumPy >= 1.26.0, scikit-learn >= 1.5.0, NetworkX >= 3.3 | DuckDB embedded OLAP + Gold Parquet Lakehouse + Scheduled batch miners |
| **Operational DB & Cache** | `operational_store.json` (1.03 MB) + in-memory TTL cache | PostgreSQL 16 (`pgvector/pgvector:pg16` with HNSW & GIN) + Redis 7 / Upstash |
| **Object Storage & Media** | Local `storage_r2_fallback` + Pillow thumbnailer (400×400) | Cloudflare R2 (S3 via `boto3`) or self-hosted MinIO (`minio/minio:latest`) |
| **Frontend Client** | Node.js, React 18.3.1, TypeScript 5.7.2, Vite 6.0.5, Recharts 2.15.0 | Static edge bundle (`npm run build` -> `dist/`) |

*Table 3: Hardware, Software, and Runtime Stack Specifications.*

---

# Methodology and Design

Project development followed an **Iterative Data-Centric Engineering Methodology** organized across five sequential phases connecting database design to quantitative evaluation:

1. **Domain & Schema Modeling:** Translating subsystems `F1`–`F9` into normalized OLTP PostgreSQL entities (`users`, `profiles`, `papers`, `paper_saves`, `collections`, `posts`, `comments`) paired with an analytical Kimball **Star Schema** (`dim_department`, `dim_user`, `dim_paper`, `dim_topic`, `fact_research_activity`, `fact_paper_saves`, `fact_search_events`).
2. **Baseline Corpus & Ground-Truth Seeding:** Executing `backend/seed/synthetic_generator.py` to generate a reproducible baseline exceeding problem-statement minimums (`500` seeded papers, `50` members across `6` departments, `2,000` posts, `10,000` DuckDB activity events) while deliberately planting duplicate DOI collision records (`paper-dup-001a` and `paper-dup-001b` sharing `10.1000/chanakya.2025.dup1`) and moderation burst flags.
3. **Authentic Institutional Integration & Sanitization:** Replacing placeholder university descriptions via `backend/scripts/import_chanakya_official.py` and `OfficialNewsSyncService` (`backend/app/services/official_sync_service.py`), establishing authentic metadata for Chanakya University's 6 constituent schools, 21 departments, 26 programmes, 8 centres, 20 faculty directory profiles (strictly decoupled from user credentials), and 30 live WordPress news posts with cached local images.
4. **Data Mining Engine Construction:** Implementing stateless algorithmic singletons in `backend/ml/` and `backend/rag/` (`HybridSearchEngine`, `RecommenderEngine`, `TrendAndSpamDetector`, `ResearchAssistantRAG`) exposed over typed FastAPI endpoints under `/api/v1/*`.
5. **Quantitative Benchmarking & Automated Testing:** Executing controlled latency benchmarks (5-run DuckDB OLAP timings), multi-query Information Retrieval relevance scoring (`P@5`, `P@10`, `R@10`, `MRR`, `nDCG@10`) on both exact and vocabulary-mismatch queries, and running 15 backend pytest and 16 frontend Vitest verification checks alongside an architectural consistency audit.

---

# System Architecture

Chanakya Research Commons implements an **eight-layer decoupled architecture** isolating user-facing CRUD transactions from analytical SQL scans and mining inference. Figure 1 illustrates the complete end-to-end flow linking the React browser client, FastAPI security/API gateway, operational persistence, external news/scholarly ingestion, DuckDB + Parquet analytical storage, and downstream data mining engines.

![Overall Eight-Layer System Architecture](docs/diagrams/fig_01.png){ width=96% }

*Figure 1: Overall Eight-Layer System Architecture of Chanakya Research Commons.*

To clarify concrete workspace realization, Table 4 maps each of the eight conceptual layers to exact files inspected in the repository.

| Architectural Layer | Functional Responsibility | Verified Codebase Modules |
| :--- | :------------------------ | :------------------------------ |
| **1. Presentation Layer** | Role-scoped dashboards, 4-panel search UI, adaptive image gallery, Recharts visualizations | `src/pages/`, `src/components/news/`, `PostImageGallery.tsx`, `ChanakyaSocialFollow.tsx` |
| **2. Application & API Gateway** | REST validation, request tracing (`X-Request-ID`, `X-Process-Time-Ms`), RBAC & exception handling | `backend/app/main.py`, `app/api/v1/router.py`, `app/core/permissions.py`, `security.py` |
| **3. Caching & Object Storage** | Search/trend REST response caching (300–600s TTL), binary image validation & 400×400 thumbs | `app/infrastructure/cache/upstash_cache.py`, `storage/r2_storage.py` |
| **4. Operational Persistence Layer** | ACID dictionaries (`operational_store.json`), audit trail, outbox events, optional Supabase sync | `app/infrastructure/database/repository.py`, `supabase/migrations/` |
| **5. Data Ingestion & Sync Layer** | 900s background WordPress REST fetcher, official entity importer, corpus generator | `app/services/official_sync_service.py`, `scripts/import_chanakya_official.py`, `seed/synthetic_generator.py` |
| **6. Data Preprocessing Layer** | HTML entity unescaping, regex cleaning, MIME/PIL validation, citation/recency scaling | `official_sync_service.py`, `r2_storage.py`, `hybrid_search.py`, `papers.py` |
| **7. Lakehouse & OLAP Warehouse** | DuckDB Star Schema dimensions/facts, co-occurrence matrix SQL, Snappy Gold Parquet export | `backend/warehouse/duckdb/warehouse_engine.py`, `data/warehouse.duckdb`, `lakehouse/gold/*.parquet` |
| **8. Data Mining & BI Analytics** | Hybrid ranking, content/collab/co-save recs, Z-score burst detection, extractive RAG, CSV export | `ml/search/hybrid_search.py`, `ml/recommendations/recommender.py`, `ml/anomaly_detection/trend_detector.py`, `rag/research_assistant.py`, `api/v1/analytics.py` |

*Table 4: Eight-Layer Architecture Mapping Across Implemented Codebase Files.*

### Deployment Topology

Figure 2 depicts the containerized multi-service deployment topology provisioned in `docker-compose.yml` alongside the hybrid cloud configuration variables declared in `backend/app/config.py`. Every FastAPI HTTP request passes through `add_process_time_and_request_id` middleware (`backend/app/main.py`), attaching unique trace headers before hitting Redis cache, DuckDB local volumes, PostgreSQL/Supabase, or MinIO/Cloudflare R2.

![Containerized and Cloud-Hybrid Deployment Topology](docs/diagrams/fig_02.png){ width=88% }

*Figure 2: Containerized & Cloud-Hybrid Deployment Topology (`docker-compose.yml`).*

---

# Database Design

The operational persistence tier enforces Third Normal Form (`3NF`) relational modeling in PostgreSQL (provisioned across two SQL migration files under `supabase/migrations/`) paired locally with key-indexed ACID serialization in `OperationalDatabase` (`backend/data/operational_store.json`). Separating identity tables from institutional public directories ensures compliance with institutional privacy: scraping public faculty biographies never creates active login credentials.

### Schema Domains and Provenance Model

The relational design spans 19 SQL tables across two cohesive domains illustrated in Figure 3:

![Operational PostgreSQL Entity-Relationship Diagram](docs/diagrams/fig_03.png){ width=94% }

*Figure 3: Operational PostgreSQL Entity-Relationship Diagram (Core Platform & Official Institutional Entities).*

1. **Core Research Commons Tables (`supabase/migrations/20261122000000_init_schema.sql`):**
   - `users` (`id`, `email UNIQUE`, `password_hash`, `role CHECK IN ('student','faculty','researcher','admin')`, `status`, `created_at`) and `profiles` (`user_id PK FK -> users`, `name`, `role`, `department`, `designation`, `research_interests TEXT[]`, `bio`, `publications_count`).
   - `papers` (`id`, `title`, `abstract`, `authors TEXT[]`, `year`, `doi`, `primary_source`, `sources TEXT[]`, `citation_count`, `pdf_url`, `embedding vector(384)`, plus a stored generated column `search_vector tsvector GENERATED ALWAYS AS (to_tsvector('english', coalesce(title,'') || ' ' || coalesce(abstract,''))) STORED`).
   - Interaction and Governance tables: `paper_saves` (`UNIQUE(user_id, paper_id)`), `collections`, `posts`, `comments` (supporting nested `parent_comment_id`), `moderation_flags`, and `audit_events` (`details JSONB`).

2. **Verified Institutional Provenance Tables (`supabase/migrations/20261122010000_chanakya_official_schema.sql`):**
   - Hierarchical organizational entities: `universities` (`univ-chanakya-01`), `schools` (6 schools), `departments` (21 departments linking `school_id`), `programmes` (`degree_level IN ('UG','PG','Doctoral','Diploma')`, `duration_years NUMERIC(3,1)`), `faculty_profiles`, `research_centres`, `announcements`, `university_events`, and `publications` (`doi UNIQUE`).
   - Ingestion governance tables: `data_sources` (recording license types and sync status) and `import_logs` (`BIGSERIAL`, `records_processed`, `records_added`, `records_updated`, `status`, `executed_at`). Every institutional record carries `source_url`, `verification_status`, and `last_verified_at`.
   - Security enforcement activates **Row-Level Security (`ENABLE ROW LEVEL SECURITY`)** on all 19 tables, granting open read access on public scholarly entities while reserving writes cleanly.

### Verified Operational SQL & Indexing Specification

To accelerate full-text and vector lookup when deployed against PostgreSQL (`pgvector/pgvector:pg16`), the schema provisions three complementary index structures (GIN inverted index, B-Tree filters, and HNSW approximate nearest-neighbor graph) alongside the stored PL/pgSQL hybrid ranking routine:

```sql
-- Indexing Provisioned in supabase/migrations/20261122000000_init_schema.sql
CREATE INDEX IF NOT EXISTS idx_papers_search ON papers USING GIN(search_vector);
CREATE INDEX IF NOT EXISTS idx_papers_year ON papers(year);
CREATE INDEX IF NOT EXISTS idx_papers_doi ON papers(doi);
CREATE INDEX IF NOT EXISTS idx_papers_embedding
    ON papers USING hnsw (embedding vector_cosine_ops);

-- Hybrid Search SQL Query (tsvector lexical + pgvector cosine similarity)
WITH keyword_matches AS (
    SELECT p.id,
           ts_rank_cd(p.search_vector,
                      websearch_to_tsquery('english', query_text)) AS rank_score
    FROM papers p
    WHERE p.search_vector @@ websearch_to_tsquery('english', query_text)
),
vector_matches AS (
    SELECT p.id, 1 - (p.embedding <=> query_embedding) AS similarity_score
    FROM papers p
    WHERE p.embedding IS NOT NULL
    ORDER BY p.embedding <=> query_embedding
    LIMIT 50
)
SELECT
    p.id, p.title, p.abstract, p.authors, p.year, p.doi,
    p.primary_source, p.citation_count,
    (COALESCE(km.rank_score, 0.0) * keyword_weight +
     COALESCE(vm.similarity_score, 0.0) * vector_weight)::FLOAT AS combined_score
FROM papers p
LEFT JOIN keyword_matches km ON p.id = km.id
LEFT JOIN vector_matches vm ON p.id = vm.id
WHERE km.rank_score > 0 OR vm.similarity_score > 0.4
ORDER BY combined_score DESC
LIMIT match_count;
```

---

# Data Warehouse Design

### 2.1 Dual-Tier Analytical Isolation (OLTP vs. OLAP)

While the operational store serves single-record REST requests (`GET /papers/{id}`, `POST /posts`), institutional intelligence queries—such as ranking departments by historical activity, isolating cross-school co-occurrence networks across thousands of events, and exporting aggregate research telemetry—require sequential full-column scans across thousands of historical events. Executing such multi-way groupings directly on operational row-oriented JSON or OLTP tables introduces unnecessary memory contention. Therefore, `WarehouseEngine` (`backend/warehouse/duckdb/warehouse_engine.py`) implements an embedded vectorized **DuckDB** data warehouse (`backend/data/warehouse.duckdb`, `2,633,728` bytes) exporting portable **Apache Parquet** columnar artifacts into `backend/data/lakehouse/gold/`. Concurrency collisions during simultaneous server execution and pytest test runs are guarded cleanly by an `except duckdb.IOException` fallback that opens a sandboxed `:memory:` DuckDB instance seamlessly. Table 5 contrasts the two implemented tiers.

| Architectural Dimension | Operational Tier (`OperationalDatabase`) | Analytical Warehouse (`WarehouseEngine` DuckDB) |
| :--- | :--- | :--- |
| **Storage Format** | Keyed JSON store (`operational_store.json`, 1.03 MB) / Supabase PostgreSQL | Embedded Columnar DuckDB (`warehouse.duckdb`, 2.63 MB) + Snappy Parquet |
| **Primary Data Model** | Normalized domain dictionaries & relational SQL tables (`3NF`) | Denormalized **Star Schema** (`fact_research_activity` + `dim_*`) |
| **Granularity** | Current mutable entity state (514 papers, 52 profiles, 30 news items) | Immutable historical activity facts (10,000 events across 5 event types) |
| **Query Mechanics** | Key lookup, filter iteration, HTTP mutations | Vectorized columnar scans, conditional aggregates, paper-pair self-joins |
| **Typical Operation** | `POST /api/v1/posts`, `DELETE /api/v1/users/{id}` | `GROUP BY department_id`, `COPY ... (FORMAT PARQUET)`, CSV BI export |

*Table 5: Implemented Operational Store vs. Analytical DuckDB Warehouse Comparison.*

### 2.2 Dimensional Model: Fact Tables, Dimension Tables, and Star Schema

Following Kimball dimensional modeling [4], the analytical warehouse centers high-volume event tables surrounded by single-hop denormalized dimension tables, illustrated in Figure 4.

![Analytical Data Warehouse Star Schema in DuckDB](docs/diagrams/fig_04.png){ width=94% }

*Figure 4: Analytical Data Warehouse Star Schema (`warehouse.duckdb` Fact & Dimension Model).*

**Star Schema vs. Snowflake Schema Choice:** Rather than normalizing `dim_department` into child sub-tables (`dim_school`, `dim_campus`) or `dim_paper` into `dim_source` and `dim_year` under a Snowflake schema, `WarehouseEngine` preserves flat star dimensions (`dim_department` stores both `name` and `school` directly). On university-scale dimension tables (< 10⁴ rows), DuckDB automatically applies lightweight dictionary compression on repeated strings in columnar blocks, eliminating multi-hop dimension join overhead during BI aggregations while keeping storage overhead negligible (`dim_department.parquet` occupies only `1,386 bytes`).

Table 6 establishes the exact granularity, primary/foreign keys, and verified runtime row counts across every implemented and proposed warehouse table.

| Table Name | Role | Status in DuckDB | Schema Grain & Key Columns | Verified Rows |
| :--- | :--- | :--- | :------------------------- | :---: |
| `dim_department` | Dimension | **Populated** | 1 row per university school (`PK: department_key`, `department_id`, `name`, `school`) | **6** |
| `dim_user` | Dimension | **Populated** | 1 row per auth user (`PK: user_key`, `user_id`, `name`, `role`, `department_id`) | **6** |
| `dim_paper` | Dimension | **Populated** | 1 row per canonical paper (`PK: paper_key`, `paper_id`, `title`, `year`, `primary_source`, `citation_count`) | **514** |
| `dim_topic` | Dimension | **DDL Only** | 1 row per research topic (`PK: topic_key`, `name`, `category`) | **0** |
| `fact_research_activity` | Fact | **Populated** | 1 row per user-paper-topic event (`PK: activity_key`, `user_id`, `department_id`, `paper_id`, `topic_name`, `event_type`, `event_timestamp`, `activity_count`) | **10,000** |
| `fact_paper_saves` | Fact | **DDL Only** | 1 row per save action (`PK: save_key`, `user_id`, `paper_id`, `saved_at`) | **0** |
| `fact_search_events` | Fact | **DDL Only** | 1 row per search query (`PK: event_id`, `user_id`, `query`, `mode`, `results_count`, `searched_at`) | **0** |
| `dim_author`, `dim_date`, `fact_citation`, `fact_post_engagement` | Extension | **Proposed** | Disambiguated authors, calendar hierarchies, paper-to-paper citation edges, engagement metrics | *Design Spec* |

*Table 6: Fact and Dimension Grain Definitions: Implemented vs. Proposed Tables.*

### 2.3 Slowly Changing Dimensions (SCD) and OLAP Warehouse SQL

Table 7 formalizes how attribute changes over time are handled across operational synchronization and longitudinal analytics. Currently, `WarehouseEngine.sync_from_repository()` executes fast full-dimension replacement (`DELETE FROM dim_*; INSERT ...`, completing in milliseconds at `514`-paper scale), aligning functionally with **SCD Type 1**. Upgrading `dim_user` to **SCD Type 2** (`effective_from`, `effective_to`, `is_current`) is specified in design for longitudinal preservation when Student Scholars advance to Research Fellows or change departments.

| Dimension Attribute | Assigned SCD Policy | Engineering Justification |
| :--- | :---: | :--- |
| `dim_paper.citation_count`, `title` | **SCD Type 1 (Overwrite)** | Dynamic citation counts and cleaned bibliographic titles reflect latest authoritative state. |
| `dim_department.name`, `school` | **SCD Type 1 (Overwrite)** | Institutional school and department renamings apply uniformly to reporting hierarchies. |
| `dim_user.role`, `department_id` | **SCD Type 2 (Proposed)** | Ensures historical student activity stays credited to the user's prior cohort upon graduation/promotion. |

*Table 7: Slowly Changing Dimension (SCD) Policy Specification.*

**Verified DuckDB Star Schema DDL and Analytical SQL Queries (`backend/warehouse/duckdb/warehouse_engine.py`):**

```sql
-- 1. Star Schema Fact & Dimension Definitions (warehouse_engine.py lines 25-64)
CREATE TABLE IF NOT EXISTS dim_department (
    department_key INTEGER PRIMARY KEY,
    department_id VARCHAR,
    name VARCHAR,
    school VARCHAR
);

CREATE TABLE IF NOT EXISTS fact_research_activity (
    activity_key VARCHAR PRIMARY KEY,
    user_id VARCHAR,
    department_id VARCHAR,
    paper_id VARCHAR,
    topic_name VARCHAR,
    event_type VARCHAR,
    event_timestamp TIMESTAMP,
    activity_count INTEGER DEFAULT 1
);

-- 2. OLAP Roll-Up: Department Research Rankings (get_department_rankings)
SELECT
    department_id,
    COUNT(*) AS total_events,
    COUNT(DISTINCT user_id) AS active_members,
    SUM(CASE WHEN event_type = 'paper_save' THEN 1 ELSE 0 END) AS saves_count,
    SUM(CASE WHEN event_type = 'post_created' THEN 1 ELSE 0 END) AS posts_count
FROM fact_research_activity
GROUP BY department_id
ORDER BY total_events DESC;

-- 3. OLAP Self-Join: Symmetric Cross-Department Collaboration Matrix
SELECT
    a1.department_id AS dept_a,
    a2.department_id AS dept_b,
    COUNT(*) AS shared_interactions
FROM fact_research_activity a1
JOIN fact_research_activity a2
  ON a1.paper_id = a2.paper_id
 AND a1.department_id < a2.department_id
 AND a1.paper_id != ''
GROUP BY a1.department_id, a2.department_id
ORDER BY shared_interactions DESC;
```

### 2.4 Bronze, Silver, and Gold Medallion Lakehouse Architecture

Following Databricks Medallion Lakehouse architecture [2], `backend/app/config.py` explicitly provisions three filesystem directories (`BRONZE_DIR`, `SILVER_DIR`, and `GOLD_DIR` inside `backend/data/lakehouse/`), depicted in Figure 5.

![Bronze-Silver-Gold Medallion Lakehouse Architecture](docs/diagrams/fig_05.png){ width=94% }

*Figure 5: Bronze–Silver–Gold Medallion Lakehouse Storage Topology.*

1. **Bronze Layer (Raw Landing):** Conceptually holds unparsed external WordPress REST API payloads, external scholarly JSON/DOI feeds, raw uploaded binaries, and domain outbox events (`db.outbox_events`, 41 tracked entries).
2. **Silver Layer (Cleaned, Conformed & Deduplicated):** Represents normalized domain records where HTML tags are stripped, image payloads are verified by Pillow, DOIs are checked for collisions, and official university metadata is verified against `chanakyauniversity.edu.in`.
3. **Gold Layer (Curated Star Schema & Columnar Parquet):** Materialized via `warehouse.export_lakehouse_parquet()` into `backend/data/lakehouse/gold/` using DuckDB native `COPY ... TO ... (FORMAT PARQUET)` compression.

**Disk Audit Transparency Note:** Direct filesystem inspection on `2026-11-27` verifies that `backend/data/lakehouse/gold/` is fully populated on disk with **four valid Snappy-compressed Parquet artifacts** (`dim_department.parquet`: 6 rows / `1,386 B`; `dim_user.parquet`: 6 rows / `1,272 B`; `dim_paper.parquet`: 514 rows / `16,663 B`; and `fact_research_activity.parquet`: **10,000 rows / `158,922 B`**), whereas `bronze/` and `silver/` directories on disk remain empty (`[]`) because raw and cleaned ingestion pipelines currently process data in memory and `operational_store.json` without persisting intermediate raw JSONL Bronze files.

### 2.5 OLAP Cube Operations Supported

The analytical warehouse enables interactive **OLAP operations** exposed via `/api/v1/admin/analytics/*` and rendered via Recharts dashboards:

- **Roll-Up:** Aggregates atomic event timestamps up to department (`dept-hss`, `dept-bio`, etc.) and institution-wide totals (`overview` KPI counts).
- **Drill-Down:** Navigates from university KPIs down to per-department activity breakdowns (`saves_count`, `posts_count`, `active_members`), top 10 research topics (`get_top_topics_mart`), and member-level inspection.
- **Slice & Dice:** Isolates conditional subsets using SQL `SUM(CASE WHEN event_type = 'paper_save' THEN 1 ELSE 0 END)` projections and frontend school/time-window filters (`7d`, `30d`, `90d`, `6mo`).
- **Co-Occurrence Pivoting & Materialized Export:** Executes symmetric paper-ID self-joins (`a1.paper_id = a2.paper_id`) generating cross-department collaboration pairs exported on demand to RFC 4180 CSV (`/export`) and Gold Parquet (`/export-parquet`).

---

# Data Collection and Integration

Chanakya Research Commons unifies internal operational events with external institutional and scholarly metadata streams, illustrated in Figure 6.

![Multi-Source Data Collection and Integration Flow](docs/diagrams/fig_06.png){ width=90% }

*Figure 6: Multi-Source Data Collection & Integration Flow (Internal + External Streams).*

### Integrated Source Inventory

1. **Official University Web & Directory Integration (`https://chanakyauniversity.edu.in/`):** Implemented in `backend/scripts/import_chanakya_official.py` and `backend/app/services/official_sync_service.py`, integrating verified metadata for `univ-chanakya-01`, **6 constituent schools**, **21 academic departments**, **26 UG/PG/Doctoral programmes**, **8 Centres of Excellence & Endowed Chairs**, **20 public faculty profiles** (linking official photos in `public/official/faculty/`), and **30 live campus news announcements** with local imagery cached under `public/official/news/`.
2. **Canonical Scholarly Bibliographic Corpus (514 Papers):** Unites seeded multi-source scholarly works matching the problem-statement open-access sources—`Chanakya Repository` (**140**), `OpenAlex` (**125**), `arXiv` (**124**), and `Semantic Scholar` (**113**)—alongside **12** verified peer-reviewed DOI publications authored by Chanakya University faculty (`DOI / Nature`, `DOI / Cell`, `DOI / Springer`, `DOI / mBio`, `DOI / Protein Science`, `DOI / Structure`). Continuous automated polling against live arXiv OAI-PMH and OpenAlex REST APIs is represented through the extensible `/api/v1/papers/import` endpoint and corpus generator (`synthetic_generator.py`), while live continuous polling focuses actively on the university's official WordPress REST feed.
3. **Internal User Interactions & Transactional Outbox:** Captures authentication events, multi-photo discussion uploads (`posts.py`), nested replies, follow relationships, search telemetry (`search_history`), and `10,000` warehouse activity rows distributed evenly across `post_created` (2,075), `paper_view` (1,997), `search_executed` (1,997), `comment_created` (1,984), and `paper_save` (1,947). Domain mutations emit audit entries (`audit_log`: 134 records) and transactional outbox events (`outbox_events`: 41 records) via `db.publish_outbox()`.

---

# ETL/ELT Pipeline

The platform executes a **hybrid ETL/ELT architecture**: lightweight **ETL** cleaning runs during external REST API ingestion (`OfficialNewsSyncService`) and corpus import (`import_chanakya_official.py`, `/papers/import`) prior to writing normalized operational records, while **ELT-style** analytical projection synchronizes entities into DuckDB (`WarehouseEngine.sync_from_repository()`) and serializes Gold Parquet tables via `COPY ... TO ... (FORMAT PARQUET)`.

![End-to-End Twelve-Stage ETL/ELT Pipeline and Fault Resilience](docs/diagrams/fig_07.png){ width=92% }

*Figure 7: End-to-End Twelve-Stage ETL/ELT Pipeline & Fault Resilience.*

### 3.1 Live Official News Synchronization Worker (`official_sync_service.py`)

Launched inside a non-blocking daemon thread during FastAPI `@app.on_event("startup")` (`backend/app/main.py` lines 62–82), `OfficialNewsSyncService.sync_official_news()` executes a resilient incremental sync loop every `900` seconds (15 minutes), also invocable on demand by administrators via `POST /api/v1/university/sync-official-news`:

- **Extraction:** Issues HTTP GET to `https://chanakyauniversity.edu.in/wp-json/wp/v2/posts?per_page=25&_embed=1` using browser-compliant `User-Agent` headers (`timeout=15s`).
- **Resilience Guard:** If network calls fail or time out, the service logs the error state (`last_sync_status = "ERROR: ..."`), returns gracefully, and strictly avoids purging or corrupting previously synced institutional announcements.
- **Media Caching:** Extracts embedded `wp:featuredmedia` URLs or fallback inline `<img>` sources, sanitizes filenames (`re.sub(r'[^a-zA-Z0-9_\-\.]', '_', filename)`), and caches images locally into `public/official/news/` (checking minimum valid file size ≥ 500 bytes).
- **Idempotent Upsert & Ticker Refresh:** Builds O(1) hash indexes `existing_by_url` and `existing_by_id` (`cu-wp-{id}`) to update modified stories in place and prepend unseen articles cleanly, automatically updating `db.ticker_announcements` with the latest 6 university headlines.

### 3.2 Warehouse Mart Materialization & Sync Mechanics

Whenever a user records activity (`record_activity_event`) or an administrator triggers cascading deletion (`db.delete_user`) or Parquet regeneration (`POST /api/v1/admin/analytics/export-parquet`), `warehouse.refresh_mart(db)` refreshes `dim_department`, `dim_user`, and `dim_paper` directly from `OperationalDatabase` dictionaries and materializes all four Gold `.parquet` tables to disk.

---

# Data Preprocessing and Transformation

Unstructured HTML news feeds, raw paper abstracts, variable citation magnitudes, user-uploaded photos, and noisy cross-archive titles require rigorous deterministic sanitization before indexing or mining.

### 4.1 Text Cleaning, HTML Unescaping, and Feature Normalization

1. **HTML Entity & Tag Sanitization (`official_sync_service.py`):** WordPress REST HTML strings are unescaped using Python `html.unescape()` and stripped of markup tags via compiled regular expression substitution (`re.sub(r'<[^>]+>', '', raw_excerpt)`) to build clean excerpts truncated cleanly at 220 characters.
2. **Tokenization & Stop-Token Pruning (`hybrid_search.py`, `research_assistant.py`):** `HybridSearchEngine._tokenize()` folds text to lowercase and extracts word boundaries via `re.findall(r"\w+", text.lower())`, eliminating punctuation noise cleanly. In `ResearchAssistantRAG`, short non-discriminative filler tokens are pruned dynamically by retaining query keywords satisfying `len(w) > 3`.
3. **Rule-Based News Classification (`categorize_post`):** Unlabeled WordPress news items are mapped deterministically into seven institutional categories (`Global MoU & Partnership`, `Research Milestone`, `Academic Conference`, `Research Publication`, `Distinguished Lecture & IKS`, `University Event`, `Campus Milestone`) via keyword indicator checks over title + content.
4. **Numeric Feature Scaling (`hybrid_search.py`):** Because raw citation counts are heavily right-skewed (`2` to `512` across the 514-paper corpus) compared to unit similarity weights, citation strength is normalized linearly and capped at 1.0 via $\tilde{C}(d) = \min(\text{citations}_d / 500.0, 1.0)$, while publication year normalizes relative to baseline 2020 via $\tilde{R}(d) = \max(0.0, (\text{year}_d - 2020) / 7.0)$.
5. **Media Bitstream Validation & Thumbnailing (`r2_storage.py`):** Every post and avatar image upload enforces MIME allow-lists (`image/jpeg`, `image/png`, `image/webp`, `image/gif`), 10 MB size guards, and PIL image header decoding (`Image.open(...).verify()`), catching corrupted or spoofed files before storing original bytes and optimized 400 × 400 compressed thumbnails.

### 4.2 Duplicate Detection and Entity Resolution

Integrating external scholarly APIs inevitably introduces duplicate records across sources (demonstrated by planted ground-truth records `paper-dup-001a` from `arXiv` and `paper-dup-001b` from `OpenAlex`, sharing DOI `10.1000/chanakya.2025.dup1` with noisy variation `" [Preprint]"` appended to the title and abbreviated author initials `"K. R. Sreenivasan"` vs. `"Prof. K. R. Sreenivasan"`). Figure 8 illustrates the multi-stage entity resolution pipeline combining active identifier matching with the proposed MinHash + LSH approximate matching workflow.

![Multi-Stage Duplicate Detection and Entity Resolution Workflow](docs/diagrams/fig_08.png){ width=52% }

*Figure 8: Multi-Stage Duplicate Detection and Entity Resolution Workflow.*

**Active Path vs. Scalable Probabilistic Design:** Currently, `POST /api/v1/papers/import` (`backend/app/api/v1/papers.py` lines 50–53) and `OfficialNewsSyncService` enforce exact **DOI / source URL / WordPress ID collision checks**, collapsing exact duplicates (`paper-dup-001a` and `paper-dup-001b` share identical DOI `10.1000/chanakya.2025.dup1`). For titles lacking shared DOIs, the scalable architectural extension uses *k*-shingling paired with **MinHash** and **Locality-Sensitive Hashing (LSH)** [7], [8]:

$$\hat{J}(A, B) = \frac{1}{m} \sum_{i=1}^{m} \mathbb{I}\big(h_i(A) = h_i(B)\big), \qquad P(\text{candidate pair} \mid s) = 1 - (1 - s^r)^b$$

where $A, B$ are *k*-shingle sets, $m = b \cdot r$ denotes *b* bands of *r* signature rows, and $s = J(A, B)$ represents true Jaccard overlap. Evaluating MinHash + LSH recall/precision across noisy text variants absent DOIs remains `[VERIFICATION REQUIRED — ARCHITECTURAL DESIGN ONLY]`.

---

# Data Mining Techniques and Algorithms

Chanakya Research Commons organizes intelligent discovery, personalization, burst monitoring, and citation-grounded answering over curated operational and warehouse data using the architecture shown in Figure 9.

![Integrated Data Mining Pipeline and Feature Transformation Flow](docs/diagrams/fig_09.png){ width=92% }

*Figure 9: Integrated Data Mining Pipeline & Feature Transformation Flow.*

Table 8 summarizes every engineered feature transformation executed at runtime across the implemented Python mining modules.

| Mining Module | Engineered Feature | Mathematical Formulation | Range |
| :--- | :--- | :---------------------------------- | :---: |
| **`HybridSearchEngine`** | `title_kw`, `abs_kw`, `author_kw` | `|{q ∈ Q : q ∈ T_f}| / (|Q| + 0.1)` | `[0.0, 1.0)` |
| **`HybridSearchEngine`** | `semantic` (Token Cosine) | `|Q_set ∩ D_set| / sqrt(|Q_set| · |D_set|)` | `[0.0, 1.0]` |
| **`HybridSearchEngine`** | `citations` & `recency` | `min(citations / 500, 1.0)`, `max(0, (year − 2020) / 7.0)` | `[0.0, 1.0]` |
| **`RecommenderEngine`** | `interest_overlap` + prior | `2.5 · |{i ∈ I_u : i ⊆ text(p)}| + citations_p / 500` | `≥ 0.0` |
| **`RecommenderEngine`** | `collab_affinity` | `2.0 · |I_u ∩ I_v| + 1.0 · I(dept_u = dept_v)` | `≥ 0.0` |
| **`TrendAndSpamDetector`** | `growth_pct` & `z_score` | `100 · (c − b) / max(1, b)`, `(c − b) / sqrt(max(10, b))` | `(-∞, +∞)` |

*Table 8: Feature Engineering Transformations Across Active Mining Engines.*

### 5.1 Lexical Retrieval (TF-IDF / BM25), Semantic Cosine, and Hybrid Search Fusion

Classical **TF-IDF** weights query terms by corpus rarity ($\text{tf}(t, d) \cdot \log(N / (\text{df}(t) + 1))$), while **Okapi BM25** [5] dampens repeated term saturation and normalizes abstract length:

$$\text{BM25}(D, Q) = \sum_{i=1}^{|Q|} \text{IDF}(q_i) \cdot \frac{f(q_i, D) \cdot (k_1 + 1)}{f(q_i, D) + k_1 \cdot \left(1 - b + b \cdot \frac{|D|}{\text{avgdl}}\right)}$$

In PostgreSQL DDL (`20261122000000_init_schema.sql`), lexical scoring uses `ts_rank_cd()` over GIN-indexed English `tsvector` documents fused with dense 384-dimensional cosine distance (`1 - (embedding <=> query_embedding)`) indexed via HNSW [15]. In the currently executing Python runtime (`HybridSearchEngine` inside `backend/ml/search/hybrid_search.py`), zero external GPU model servers are required; instead, lexical coverage scores (`_compute_keyword_score`) blend with lightweight binary bag-of-words **Token-Set Cosine Similarity** (`_compute_semantic_score`), illustrated across all four panels in Figure 10.

![Four-Panel Hybrid Search Ranking and Cache Architecture](docs/diagrams/fig_10.png){ width=94% }

*Figure 10: Four-Panel Hybrid Search Ranking & Upstash Redis Cache Architecture (`HybridSearchEngine`).*

Specifically, for query token list $Q$ and document $d = (d_{\text{title}}, d_{\text{abs}}, d_{\text{auth}})$, `HybridSearchEngine` computes:

$$S_{\text{sem}}(Q, d) = \frac{|Q_{\text{set}} \cap D_{\text{set}}|}{\sqrt{|Q_{\text{set}}| \cdot |D_{\text{set}}|}}$$

and aggregates signals according to user-selected search mode:

- **Keyword Mode:** $S_{\text{kw\_mode}} = 0.50\, S_{\text{kw}}(Q, d_{\text{title}}) + 0.30\, S_{\text{kw}}(Q, d_{\text{abs}}) + 0.20\, S_{\text{kw}}(Q, d_{\text{auth}})$
- **Semantic Mode:** $S_{\text{sem\_mode}} = S_{\text{sem}}(Q, d_{\text{title}} \parallel d_{\text{abs}})$
- **Hybrid Fusion Mode (Default):**

$$S_{\text{hybrid}}(Q, d) = 0.35\, S_{\text{kw}}(Q, d_{\text{title}}) + 0.25\, S_{\text{kw}}(Q, d_{\text{abs}}) + 0.20\, S_{\text{sem}}(Q, d) + 0.10\,\tilde{C}(d) + 0.10\,\tilde{R}(d)$$

Candidates scoring > 0.05 partition across `external_papers` (filtered to `arXiv`, `OpenAlex`, `Semantic Scholar`), `university_library` (filtered to `Chanakya Repository`, `Institutional Vault`, `Faculty Preprints`, with fallback to `paper_candidates[10:20]`), `members` (`0.40·name + 0.30·dept + 0.30·interests`), and `posts` (`0.40·title + 0.30·content + 0.30·tags`), cached for 300 seconds in Upstash Redis (`crc:search:*`). **Code Audit Discovery:** Because `external_results` and `library_results` whitelist specific source strings (`lines 94–95`), verified faculty records tagged `'DOI / Nature'` or `'DOI / Cell'` are bypassed by the named source filters unless caught incidentally by fallback slicing.

### 5.2 Content-Based, Collaborator, and Association Rule Recommendations

Implemented inside `RecommenderEngine` (`backend/ml/recommendations/recommender.py`) and depicted in Figure 11, three distinct recommendation mechanisms serve `F6`:

![Multi-Strategy Recommendation and Co-Save Mining Architecture](docs/diagrams/fig_11.png){ width=88% }

*Figure 11: Multi-Strategy Recommendation & Co-Save Association Mining (`RecommenderEngine`).*

1. **Content-Based Literature Recommendation (`recommend_papers`):** Filters out papers present in user `u`'s `db.saves` set, computes substring overlap between lowercase `research_interests` $I_u$ and paper title + abstract text weighted by normalized citation popularity: $\text{Score}(u, p) = 2.5 \cdot |\{i \in I_u : i \subseteq \text{text}(p)\}| + \text{citations}_p / 500.0$, attaching explicit explainability banners (`"Matches your interest in ..."` or `"Popular in your research field"`).
2. **Collaborator Matching (`recommend_collaborators`):** Computes interest intersection $|I_u \cap I_v|$ weighted 2.0× with a +1.0 intra-departmental bonus across all 52 profiles, enabling cold-start onboarding for new users having zero interaction history via their profile tags alone.
3. **Association Rule Mining — Apriori, FP-Growth & Implemented Co-Save Engine (`get_also_saved`):** Classical market-basket association rule mining [9], [10] discovers frequent co-occurrence implications $X \Rightarrow Y$ governed by Support, Confidence, and Lift:

$$\text{Support}(X \Rightarrow Y) = \frac{|\{t \in T : X \cup Y \subseteq t\}|}{|T|}, \qquad \text{Confidence}(X \Rightarrow Y) = \frac{\text{Support}(X \cup Y)}{\text{Support}(X)}$$

$$\text{Lift}(X \Rightarrow Y) = \frac{\text{Confidence}(X \Rightarrow Y)}{\text{Support}(Y)} = \frac{P(X \cap Y)}{P(X)P(Y)}$$

While **Apriori** generates multi-item candidate sets iteratively using downward closure and **FP-Growth** compresses transactions into a prefix tree (`FP-Tree`, runnable via `mlxtend` for high-order itemsets), the active runtime `RecommenderEngine.get_also_saved(paper_id)` directly constructs pairwise basket sets `users_who_saved` from `db.saves`, aggregates co-saved paper frequencies, and outputs sorted recommendations carrying `support_score = co_save_count / max(1, |users_who_saved|)` (equivalent to conditional Confidence $P(p_{\text{other}} \mid p_{\text{target}})$). Batch Apriori/FP-Growth multi-item rule mining and latent matrix factorization (SVD/ALS [6]) represent scalable architectural extensions when save volume grows cleanly past the single active save left in `operational_store.json`.

### 5.3 Clustering and Topic Modeling *(Architectural Design)*

Unsupervised clustering organizes uncategorized research abstracts into institutional subject taxonomies (`F9`). While `scikit-learn >= 1.5.0` is provisioned in `backend/requirements.txt`, codebase inspection verifies that automated **K-Means** [11] and **Agglomerative Hierarchical Clustering** are not invoked inside live API handlers—marking all empirical clustering outputs as `[VERIFICATION REQUIRED — ARCHITECTURAL DESIGN ONLY]`. Architecturally:

- **K-Means Optimization** minimizes intra-cluster squared Euclidean distance across *K* clusters over $L_2$-normalized TF-IDF or SBERT vectors:
  $$J = \sum_{k=1}^{K} \sum_{x_i \in S_k} \|x_i - \mu_k\|_2^2$$
- **Agglomerative Hierarchical Clustering** builds nested bottom-up merge dendrograms matching Chanakya University's natural `topic -> department -> school` hierarchy.
- **Cluster Validation** relies on the mean **Silhouette Coefficient** [12], $s(i) = (b(i) - a(i)) / \max(a(i), b(i)) \in [-1, 1]$, balancing intra-cluster cohesion $a(i)$ against nearest-neighbor separation $b(i)$.

### 5.4 Citation Network Analysis and PageRank

`networkx >= 3.3` is installed in the backend environment (`backend/requirements.txt`), while `backend/ml/graph_analysis/` exists as an architectural package directory. Directed **PageRank** [18] computes recursive scholarly influence over directed citation edges $u \to v$:

$$PR(v) = \frac{1 - d}{|V|} + d \sum_{u \in B_v} \frac{PR(u)}{L(u)}, \qquad d = 0.85$$

where $B_v$ denotes papers citing $v$ and $L(u)$ denotes out-degree citations. Because the seeded `514`-paper JSON schema tracks aggregate `citation_count` integers rather than explicit `referenced_works` citation edge lists, full directed paper-level PageRank awaits OpenAlex edge ingestion (`[VERIFICATION REQUIRED]`). Meanwhile, **weighted bipartite department-to-department collaboration graph edges** execute actively inside DuckDB (`get_cross_department_collaboration_matrix()`), extracting 15 symmetric cross-department interaction weights directly from the 10,000 activity events.

### 5.5 Trend Velocity Detection and Moderation Anomaly Monitoring

Implemented inside `TrendAndSpamDetector` (`backend/ml/anomaly_detection/trend_detector.py`) and depicted in Figure 12, subsystem `F7` tracks temporal topic bursts and actor abuse:

![Topic Velocity Z-Score Spike and Collaboration Topology](docs/diagrams/fig_12.png){ width=54% }

*Figure 12: Topic Velocity Z-Score Spike Pipeline (`TrendAndSpamDetector`) & Co-Occurrence Graph Topology.*

1. **Statistical Topic Spike Formula:** Comparing current 7-day window frequency $c$ against baseline window $b$ under a variance-stabilized Poisson noise approximation ($\sigma \approx \sqrt{\max(10, b)}$):
   $$\text{Growth Rate (\%)} = \left(\frac{c - b}{\max(1, b)}\right) \times 100, \qquad Z = \frac{c - b}{\sqrt{\max(10, b)}}$$
   Topics crossing `Z > 2.0` raise `is_spike = True` and transition status to `ACCELERATING`. Note candidly that `get_trending_topics()` currently computes these formulas over an 8-item deterministic baseline array rather than querying live DuckDB timestamps dynamically.
2. **Moderation Watchdog & Multivariate Anomaly Extension:** `get_moderation_flags()` surfaces seeded ground-truth anomalous events (`flag-001 SPAM_BURST`: 14 predatory links in 90s; `flag-002 ANOMALOUS_SEARCH_VOLUME`: 4,200 queries across 3 minutes; `flag-003 DUPLICATE_PAPER_CLUSTER`: 3 duplicate submissions) allowing admins to resolve states via `POST /trends/admin/flags/{id}/review`. Scaling anomaly detection from static rate alerts to unsupervised multi-feature isolation targets **Isolation Forest** [13] (`scikit-learn` architectural design), scoring path length $E(h(x))$ across random split trees: $s(x, \psi) = 2^{-E(h(x))/c(\psi)}$.

### 5.6 Citation-Grounded RAG Research Assistant

`ResearchAssistantRAG` (`backend/rag/research_assistant.py`) grounds plain-language inquiries against verified abstracts in `OperationalDatabase`, illustrated in Figure 13.

![Citation-Grounded RAG Pipeline](docs/diagrams/fig_13.png){ width=92% }

*Figure 13: Citation-Grounded Retrieval-Augmented Generation Pipeline (`ResearchAssistantRAG`).*

Query tokens (`len(w) > 3`) rank matching candidate abstracts, extract top-3 works, slice exact two-sentence snippets labeled `Abstract & Methodology` alongside word counts and monotonically decaying confidence scores (`0.87`, `0.82`, `0.77`), construct numbered `[1]`–`[3]` citations carrying paper DOIs, synthesize a deterministic grounded response anchored directly to retrieved titles, and persist multi-turn dialogue state in `db.assistant_conversations`. Table 9 summarizes algorithm status across the entire mining tier.

| Algorithm / Technique | Codebase Location | Status | Time Complexity |
| :--- | :--- | :--- | :--- |
| **Hybrid Search (Lexical + Token Cosine + Priors)** | `hybrid_search.py` | **Implemented & Active** | `O(N · (|Q| + L_bar))` |
| **Dense Vector ANN Search (`pgvector` HNSW)** | `20261122000000_init_schema.sql` | **SQL DDL Only** (`emb=0`) | `O(log N)` ANN lookup |
| **Exact DOI / URL / ID Entity Deduplication** | `papers.py`, `official_sync_service.py` | **Implemented & Active** | `O(1)` / `O(N)` check |
| **Approximate Deduplication (MinHash + LSH)** | Architectural Spec | **Proposed Design** | `O(m · L_bar + b · N)` |
| **Content Interest & Collaborator Matching** | `recommender.py` | **Implemented & Active** | `O(N + M)` |
| **Pairwise Co-Save Association Mining** | `recommender.py` (`get_also_saved`) | **Implemented** (sparse saves) | `O(|S|)` |
| **Batch Apriori / FP-Growth & Matrix Factorization** | Architectural Spec (`mlxtend`) | **Proposed Design** | Dataset-dependent |
| **K-Means / Hierarchical / DBSCAN Clustering** | Architectural Spec (`scikit-learn`) | **Proposed Design** | `O(I · K N d)` |
| **Department Co-Occurrence Graph Matrix** | `warehouse_engine.py` | **Implemented & Active** | Self-join in DuckDB |
| **Citation Graph PageRank** | Architectural Spec (`networkx`) | **Proposed Design** | `O(I · |E|)` |
| **Z-Score Topic Velocity & Flag Watchdog** | `trend_detector.py` | **Implemented** (static baseline) | `O(|T|)` |
| **Multivariate Isolation Forest Anomaly Scoring** | Architectural Spec (`scikit-learn`) | **Proposed Design** | `O(n log ψ)` |
| **Extractive Grounded RAG Synthesis** | `research_assistant.py` | **Implemented & Active** | `O(N · |Q|)` |

*Table 9: Algorithm Implementation Status, Computational Complexity, and Verification Matrix.*

---

# Implementation

The implemented repository balances zero-cost local reproducibility (`operational_store.json` + `warehouse.duckdb`) with drop-in cloud adapters configured via `.env` environment settings (`backend/app/config.py`).

### 6.1 Backend Services, Security, and Caching Implementation

`backend/app/main.py` instantiates FastAPI `1.0.0`, mounts CORS middleware for Vite clients (`localhost:3000`, `localhost:5173`), attaches HTTP correlation/latency headers (`X-Request-ID`, `X-Process-Time-Ms`), registers structured exception contracts (`ChanakyaException`), mounts static fallback media storage (`/storage/local/`), spawns the 900-second `OfficialNewsSyncService` daemon thread on startup, and wires all 12 modular API v1 routers under `/api/v1/*`: `/auth`, `/users`, `/admin/users`, `/papers`, `/library`, `/posts`, `/search`, `/recommendations`, `/trends`, `/assistant`, `/admin/analytics`, and `/university`.

Security in `app/core/security.py` employs salted PBKDF2-HMAC-SHA256 (`100,000` rounds) with constant-time verification (`hmac.compare_digest`) and `HS256` JWT tokens (`ACCESS_TOKEN_EXPIRE_MINUTES = 120`, `REFRESH_TOKEN_EXPIRE_DAYS = 7`). Role authorization enforces granular capability checks via `require_role(["admin"])` on analytics, user role/status/deletion endpoints, and news CMS mutations (`POST /university/announcements`).

### 6.2 Multi-Image Storage & Real-Time Institutional Portals

In `backend/app/infrastructure/storage/r2_storage.py`, `CloudflareR2Storage.upload_image()` enforces binary Pillow decoding (`Image.open().verify()`), extracts width/height metadata, writes full-resolution objects to Cloudflare R2 (via Boto3) or `/storage/local/`, and generates optimized ≤ 400 × 400 JPEG/PNG/WebP thumbnails. Deleting a discussion post (`DELETE /api/v1/posts/{post_id}`) automatically invokes `r2_storage.delete_file()` on both original and thumbnail assets, preventing orphaned storage growth. Meanwhile, `/api/v1/university/*` (`backend/app/api/v1/university.py`) exposes complete institutional directories, verified faculty search, carousel slide CRUD, scrolling ticker updates, and admin news publishing endpoints.

### 6.3 Frontend Application & Client State Architecture

Built with React 18.3.1, TypeScript 5.7.2, Vite 6.0.5, Tailwind CSS 3.4.17, and Recharts 2.15.0, the web client (`src/app/routes.tsx`) provides responsive Light/Dark workspaces across Student, Faculty, Researcher, and Administrator personas. State management (`src/stores/useAppStore.ts`) hydrates canonical papers (`/api/v1/papers?limit=200`) and live university announcements (`/api/v1/university/announcements`) from FastAPI on startup, persisting user sessions and collections locally for resilient offline demonstrations. Reusable components deliver official circular social links extracted directly from `chanakyauniversity.edu.in` (`ChanakyaSocialFollow.tsx`), adaptive 1–5+ photo feed galleries with lightbox zoom (`PostImageGallery.tsx`), client-side avatar cropping (`ProfilePhotoEditModal.tsx`), and interactive university news carousels (`ChanakyaHeroCarousel.tsx`). **Frontend Integration Audit Note:** While `src/services/api.ts` implements typed REST wrappers for `/search`, `/assistant/chat`, and `/admin/analytics/overview`, several UI views (`UnifiedSearchPage.tsx`, `RecommendationsPage.tsx`, `TrendsPage.tsx`, and `AdminDashboard.tsx`) still compute client-side filtering or bind charts to `useAppStore` / `MOCK_ADMIN_ANALYTICS`, and `api.getRecommendations()` calls `/recommendations` instead of FastAPI's `/recommendations/papers` route—identified cleanly for full client-server alignment.

---

# Results and Discussion

All quantitative measurements documented below were executed directly against the persisted project workspace on **2026-11-27** inside `backend/.venv` (Python 3.14.6, DuckDB 1.x, PyArrow, Vitest 4.1.12, Pytest 9.2.0). Zero unexecuted metrics or theoretical estimates are substituted for measured numbers; unimplemented pipelines are marked `[VERIFICATION REQUIRED]`.

### 7.1 Verified Dataset Inventory & Completeness Audit

Direct programmatic inspection of `backend/data/operational_store.json` (`1,028,069` bytes) and `backend/data/warehouse.duckdb` (`2,633,728` bytes) confirms record volumes against problem-statement targets in Table 10 and metadata completeness in Table 11.

| Dataset Entity | Target | Operational JSON Store | DuckDB Warehouse | Engineering Explanation |
| :--- | :---: | :---: | :---: | :---------------------------------------- |
| **Scholarly Papers** | ≥ 500 | **514** | **514** (`dim_paper`) | **Exceeded:** 140 Chanakya Repo, 125 OpenAlex, 124 arXiv, 113 Semantic Scholar, 12 DOI/Peer-Reviewed works. |
| **University Members** | ≥ 50 | **52 profiles** (6 users) | **6** (`dim_user`) | **Exceeded:** 52 profiles stored; 20 verified `faculty_profiles` excluded from auto-logins per privacy policy. |
| **Schools / Departments** | ≥ 6 | **6 Schools / 21 Depts** | **6** (`dim_department`) | **Exceeded:** Covers all 6 authentic Chanakya University constituent schools and 26 programmes. |
| **Posts & Comments** | ≥ 2,000 | **9 Posts / 8 Comments** | — | **Intentional Cleanup:** `import_chanakya_official.py` purged 2,000 synthetic posts to retain verified discussions. |
| **Activity Events** | ≥ 10,000 | **1 save / 7 searches** | **10,000** (`fact_research_activity`) | **Met in DuckDB:** 2,075 posts, 1,997 views, 1,997 searches, 1,984 comments, 1,947 saves retained in OLAP store. |
| **Institutional News** | Official Feed | **30 Live Articles** + 6 Ticker | — | Continuously updated from `chanakyauniversity.edu.in` WP REST API. |

*Table 10: Verified Repository Dataset Inventory vs. Problem Statement Targets.*

| Field Audited (`papers`) | Non-Null Count | Completeness | Quality Audit Observation |
| :--- | :---: | :---: | :---------------------------------------- |
| `title` | 514 / 514 | **100.0%** | Valid strings across all records; zero null titles. |
| `abstract` | 514 / 514 | **100.0%** | Full abstract text present across every paper (`1995`–`2026`). |
| `authors` | 514 / 514 | **100.0%** | Non-empty author arrays verified. |
| `doi` | 514 / 514 | **100.0%** | 513 unique DOIs + 1 planted duplicate cluster (`10.1000/chanakya.2025.dup1` across `paper-dup-001a` & `paper-dup-001b`). |
| `embedding` (`vector(384)`) | 0 / 514 | **0.0%** | Unpopulated in operational JSON; `pgvector` HNSW column requires batch embedding worker. |

*Table 11: Data Quality Completeness & Duplicate Audit on 514 Canonical Papers.*

### 7.2 Analytical Data Warehouse Performance (`warehouse.duckdb` & Parquet)

Executing five-run benchmarks directly over `warehouse.duckdb` (10,000 `fact_research_activity` rows) and `fact_research_activity.parquet` (`158,922` bytes) confirms sub-5 millisecond OLAP latency across all departmental and topic aggregations, summarized in Table 12 and plotted in Figure 14.

| Analytical Query Benchmark | Rows | Min Latency | Mean (5 Runs) | Top Observed Result |
| :--- | :---: | :---: | :---: | :---------------------------------------- |
| **`DeptRankings`** (`GROUP BY department_id`) | 6 | 1.33 ms | **4.15 ms** | `dept-hss`: 1,729 events (`326` saves, `367` posts) |
| **`TopTopics`** (`GROUP BY topic_name LIMIT 10`) | 10 | 1.06 ms | **1.34 ms** | `Vedic Epistemology & NLP`: 885 events (50 researchers) |
| **`CollabMatrix`** (Symmetric `a1.paper_id = a2.paper_id`) | 15 pairs | 4.14 ms | **4.85 ms** | `dept-hss` ↔ `dept-iks`: 5,897 shared interactions |
| **`ParquetScan`** (`read_parquet('fact_research_activity.parquet')`) | 5 types | 0.43 ms | **1.30 ms** | `post_created`: 2,075; `paper_view`: 1,997; `search_executed`: 1,997 |
| **`StarJoin`** (`fact_research_activity` JOIN `dim_department`) | **0 rows** | 0.16 ms | **0.19 ms** | **Returns 0 rows due to `dept-*` vs. `school-*` ID mismatch** |

*Table 12: Measured DuckDB Analytical Warehouse Query Latencies (5-Run Benchmark).*

![Measured DuckDB OLAP Latencies and Department Activity Volume](docs/diagrams/fig_14.png){ width=96% }

*Figure 14: Measured DuckDB OLAP Latencies (5-Run Mean/Min) & Department Research Engagement Volume.*

**Key Warehouse Finding:** Snappy Parquet serialization compresses all 514 `dim_paper` bibliographic records into `16,663` bytes (`32.4` bytes/record) and all 10,000 `fact_research_activity` rows into `158,922` bytes (`15.9` bytes/event), enabling direct zero-copy scanning in **1.30 ms**. However, testing `StarJoin` exposed a real referential key divergence: `WarehouseEngine.sync_from_repository()` populates `dim_department.department_id` with school keys (`school-eng`, `school-bio`, etc.), whereas `synthetic_generator.py` populated `fact_research_activity.department_id` with department strings (`dept-cse`, `dept-bio`, etc.). Single-table fact aggregations (`DeptRankings`, `CollabMatrix`) function rapidly, while `fact` JOIN `dim_department` inner joins return 0 rows until conformed integer `department_key` surrogate lookups are introduced.

### 7.3 Information Retrieval Evaluation (`HybridSearchEngine`)

To avoid misleading optimism from testing only seeded synthetic phrases, `HybridSearchEngine` was benchmarked across two distinct 5-query suites over all `514` papers: (A) **Canonical Domain Topic Queries** matching seeded abstract phrases (*"Quantum Kernel Methods"*, *"Graph Neural Networks"*, *"Sanskrit NLP Epistemology"*, *"Algorithmic Trading Transformer"*, *"CRISPR Cas9 Therapeutics"*), and (B) **Hard Vocabulary-Mismatch & Genuine Faculty DOI Queries** (*"protein structure x-ray dna repair"*, *"mycobacteria tuberculosis antimicrobial resistance"*, *"privacy preserving federated machine learning"*, *"ancient indian philosophy manuscript ontology"*, *"neural networks drug binding docking"*). Metrics were computed on the ranked `external_papers` panel (`top-12` output) using standard IR formulations [3], [5]:

$$P@K = \frac{|\text{Ret}_{1..K} \cap R_{\text{gt}}|}{K}, \quad \text{MRR} = \frac{1}{|Q|} \sum_{i=1}^{|Q|} \frac{1}{\text{rank}_i}, \quad \text{nDCG}@K = \frac{\sum_{i=1}^{K} \frac{\text{rel}_i}{\log_2(i+1)}}{\text{IDCG}@K}$$

Table 13 and Figure 15 (left subplot) contrast performance across both evaluation regimes.

| Evaluation Suite & Retrieval Mode | Mean Latency | Max Latency | P@5 | P@10 | R@10 | MRR | nDCG@10 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Canonical Suite — `keyword`** | 10.83 ms | 16.67 ms | **1.000** | **1.000** | 0.166 | **1.000** | **1.000** |
| **Canonical Suite — `semantic`** *(Token Cosine)* | 7.08 ms | 7.62 ms | **1.000** | **1.000** | 0.166 | **1.000** | **1.000** |
| **Canonical Suite — `hybrid`** *(Fusion)* | **6.72 ms** | 6.96 ms | **1.000** | **1.000** | 0.166 | **1.000** | **1.000** |
| **Hard / Mismatch Suite — `keyword`** | — | — | 0.360 | 0.360 | 0.029 | 0.500 | 0.371 |
| **Hard / Mismatch Suite — `semantic`** *(Token Cosine)* | — | — | 0.360 | **0.400** | **0.034** | **0.600** | **0.410** |
| **Hard / Mismatch Suite — `hybrid`** *(Fusion)* | — | — | **0.400** | 0.360 | 0.031 | 0.467 | 0.361 |

*Table 13: Measured Search Latency & IR Effectiveness Across Canonical and Hard Vocabulary-Mismatch Queries.*

![Information Retrieval Benchmark and Topic Z-Score Velocity](docs/diagrams/fig_15.png){ width=96% }

*Figure 15: Information Retrieval Benchmark (Canonical vs. Vocabulary-Mismatch Queries) & Topic Z-Score Burst Velocity.*

**Diagnostic Discussion of Hard-Query Results:** While canonical queries return flawless `P@10 = 1.000` and `MRR = 1.000` (with `Recall@10 = 0.166` bounded arithmetically because returning top-10 from ~40–111 matching seeded papers per topic caps recall near `10 / 60`), hard-query diagnostics reveal two critical engineering behaviors:

1. **Why Genuine Faculty DOI Queries Returned 0 External Hits:** Queries `"protein structure x-ray dna repair"` and `"mycobacteria tuberculosis antimicrobial resistance"` targeted verified Chanakya University Biosciences papers tagged `'DOI / Nature'`, `'DOI / Cell'`, and `'DOI / mBio'`. Because `hybrid_search.py` lines 94–95 restrict `external_papers` to `["arXiv", "OpenAlex", "Semantic Scholar"]` and `university_library` to `["Chanakya Repository", "Institutional Vault", "Faculty Preprints"]`, papers carrying `'DOI / ...'` source tags are omitted from strict panel filters.
2. **Vocabulary Mismatch & Weight Dilution:** Because active `_compute_semantic_score` relies on exact token intersection rather than dense 384-dim semantic vectors, `"x-ray"` fails to match `"crystal structure"` without neural synonyms (`pgvector` remains `[VERIFICATION REQUIRED]`). Additionally, `semantic` outperforms `hybrid` (`nDCG@10 = 0.410` vs. `0.361`) on hard queries because hybrid mode assigns 20% linear score weight to global `citation_count` and recency, elevating highly cited non-target papers ahead of weakly matched titles.

### 7.4 Recommendation, Trend Velocity, RAG, and Duplicate Evaluation

- **Recommender Engine (`RecommenderEngine`, evaluated for `usr-student-001`):** `recommend_papers(limit=10)` executed in **0.68 ms** yielding 10 ranked papers (top relevance score `5.898`); `recommend_collaborators(limit=5)` executed in **0.05 ms** yielding 5 matching peers (top affinity score `3.0`). `get_also_saved()` executed in **0.01 ms** and returned `0` candidates because `operational_store.json` holds only `1` active save following official cleanup (offline precision/recall/lift benchmarking over populated `db.saves` reconstructed from DuckDB's 1,947 historical saves remains `[VERIFICATION REQUIRED]`).
- **Trend Burst Evaluation (`TrendAndSpamDetector`):** Executed in **0.01 ms** over the 8 baseline topics summarized in Table 14 and Figure 15 (right subplot), classifying 6 accelerating domains (`Z > 2.0`) and 2 steady baselines.
- **Grounded RAG (`ResearchAssistantRAG`):** Answered `"What are the key methodologies in molecular property prediction?"` in **0.80 ms**, returning `3` numbered citations and `3` sliced methodology abstract passages.
- **Duplicate Detection Evaluation:** Exact DOI hashing across 514 records isolates the planted duplicate cluster (`10.1000/chanakya.2025.dup1` across `paper-dup-001a` and `paper-dup-001b`). Evaluation of unimplemented batch algorithms (**K-Means Silhouette**, **PageRank correlation**, **Apriori/FP-Growth lift**, **Isolation Forest AUC-ROC**, **MinHash/LSH F1**, and **384-dim `pgvector` HNSW latency**) remains `[VERIFICATION REQUIRED]`.

| Research Topic | Current 7-Day (c) | Baseline (b) | Growth Rate | Z-Score | Classification Status |
| :--- | :---: | :---: | :---: | :---: | :--------------------- |
| **Graph Neural Networks** | 412 | 180 | **+128.9%** | **17.29** | `ACCELERATING` (`is_spike = True`) |
| **Vedic Epistemology & NLP** | 290 | 140 | **+107.1%** | **12.68** | `ACCELERATING` (`is_spike = True`) |
| **Post-Quantum Cryptography** | 185 | 90 | **+105.6%** | **10.01** | `ACCELERATING` (`is_spike = True`) |
| **Quantum Machine Learning** | 328 | 195 | **+68.2%** | **9.52** | `ACCELERATING` (`is_spike = True`) |
| **Multimodal Transformers** | 310 | 200 | **+55.0%** | **7.78** | `ACCELERATING` (`is_spike = True`) |
| **CRISPR-Cas9 Therapeutics** | 245 | 210 | +16.7% | **2.42** | `ACCELERATING` (`is_spike = True`) |
| **Public Health Governance** | 198 | 175 | +13.1% | 1.74 | `STEADY` (`is_spike = False`) |
| **Financial Econometrics** | 142 | 130 | +9.2% | 1.05 | `STEADY` (`is_spike = False`) |

*Table 14: Measured Topic Velocity, Growth Percentage & Z-Score Spike Outputs (`TrendAndSpamDetector`).*

### 7.5 Architectural Gap Audit

Table 15 synthesizes all concrete architectural discrepancies verified during direct code and data inspection.

| Subsystem / Layer | Verified Finding in Codebase | Severity | Concrete Remediation Path |
| :--- | :------------------------------------ | :---: | :---------------------------------- |
| **Warehouse Star Join (`warehouse.duckdb`)** | `fact_research_activity.department_id` holds `dept-*` while `dim_department.department_id` holds `school-*`. Inner join yields `0` rows. | **HIGH** | Align canonical department IDs via integer surrogate `department_key` lookup in ETL ingest and `sync_from_repository()`. |
| **Search Panel Source Filter (`hybrid_search.py`)** | Whitelisted source lists (`arXiv`, `OpenAlex`, `Semantic Scholar` / `Chanakya Repository`) skip verified `'DOI / Nature'` / `'DOI / Cell'` faculty records. | **HIGH** | Expand `university_library` source filter predicate to match `"DOI /"` prefixes and `"Chanakya"` entries directly. |
| **Dev Auth Fallback (`permissions.py`)** | `get_current_user()` defaults missing `Authorization` headers to `usr-student-001` for local Swagger testing. | **HIGH (Prod)** | Enforce strict fail-closed HTTP 401 outside local development (`if settings.ENVIRONMENT != "local"`). |
| **Medallion Disk Folders & Secondary Facts** | `bronze/` and `silver/` folders are empty on disk; `dim_topic`, `fact_paper_saves`, `fact_search_events` hold `0` rows while `db.saves` holds `1` save. | **MEDIUM** | Persist immutable `bronze/*.jsonl` dumps on fetch and backfill `fact_paper_saves` / `db.saves` from historical save events. |
| **Unpopulated `embedding` Vectors & Baseline Trends** | `embedding = 0` across 514 JSON papers (`pgvector` inactive); `TrendAndSpamDetector` reads deterministic baseline counts instead of DuckDB timestamps. | **MEDIUM** | Run `all-MiniLM-L6-v2` batch worker for 384-dim vectors and replace static topic lists with live DuckDB sliding-window SQL. |
| **Frontend API Path Alignment (`api.ts`)** | `api.getRecommendations()` targets `/recommendations` instead of `/recommendations/papers`; key UI pages bind `useAppStore` hydrated data + `MOCK_ADMIN_ANALYTICS`. | **LOW–MED** | Update `api.ts` endpoint paths and wire `UnifiedSearchPage`, `TrendsPage`, and `AdminDashboard` directly to FastAPI REST responses. |

*Table 15: Architectural Discrepancy & Implementation Gap Audit Matrix.*

---

# Testing and Validation

Verification combines end-to-end REST integration testing via FastAPI `TestClient`, frontend UI/store testing via Vitest and React Testing Library in `jsdom`, and TypeScript production bundling (`vite build`). All test suites were executed after the final repository edits.

| Test Suite | Scope & Covered Checks | Execution Command | Verified Result |
| :--- | :-------------------------------------- | :------------------- | :---: |
| **Backend Integration (`test_backend.py`)** | Health/DuckDB status (`BE-01`), 4-role JWT login (`BE-02`), directory (`BE-03`), library saves (`BE-04`), posts/comments/upvotes (`BE-05`), F5 4-panel search (`BE-06`), F6 recs (`BE-07`), F7 Z-score trends (`BE-08`), F8 RAG citations (`BE-09`), F9 DuckDB analytics & CSV (`BE-10`), 320×240 PNG upload & cleanup (`BE-11`), avatar upload & patch (`BE-12`), official university endpoints (`BE-13`), admin user RBAC/delete (`BE-14`), admin news CMS lifecycle (`BE-15`). | `cd backend && PYTHONPATH=. .venv/bin/pytest tests/test_backend.py -v` | **15 / 15 PASSED** (`18.66s`) |
| **Frontend Store (`store.test.ts`)** | Persona switching across Student/Faculty/Researcher/Admin, paper save toggling, discussion upvoting/creation, collection CRUD, assistant citations. | `npm test -- --run` | **6 / 6 PASSED** (`20ms`) |
| **Frontend UI (`components.test.tsx`)** | `RoleBadge` rendering, `PaperCard` badges & citations, `PostCard` & skeletons, `PostImageGallery` 1–5+ image grid & lightbox, `ProfilePhotoEditModal`, `UniversityNewsSection`, `ChanakyaSocialFollow` 6 official URLs. | `npm test -- --run` | **10 / 10 PASSED** (`86ms`) |
| **Production Build (`vite build`)** | Full strict TypeScript compilation (`tsc`) and production asset bundling across 2,045 modules. | `npm run build` | **0 ERRORS** (`2.25s`) |

*Table 16: Backend Pytest (15/15) & Frontend Vitest (16/16) Validation Summary.*

---

# Conclusion

**Chanakya Research Commons** delivers a unified full-stack Data Warehousing and Data Mining platform tailored specifically to the academic ecosystem of Chanakya University, Bengaluru. By cleanly isolating operational ACID storage (`OperationalDatabase` + 19-table Supabase PostgreSQL/`pgvector` schema) from vectorized columnar OLAP processing in **DuckDB** (`warehouse.duckdb`) and **Apache Parquet** Gold tables, the system executes institutional rankings, topic velocity aggregations, and 15-pair symmetric cross-department collaboration matrices in **1.30–4.85 ms** across 10,000 analytical fact rows.

Across all nine required subsystems (`F1`–`F9`), authentic university governance data (6 constituent schools, 21 departments, 26 programmes, 8 centres, 20 verified faculty profiles, and live WordPress REST sync with `chanakyauniversity.edu.in`) integrates seamlessly alongside a 514-paper scholarly repository. Empirical benchmarking establishes `6.72–10.83 ms` search latencies across keyword, token-cosine, and hybrid fusion engines (`P@5 = 1.000`, `MRR = 1.000`, `nDCG@10 = 1.000` on canonical queries; `nDCG@10 = 0.361–0.410` on hard vocabulary-mismatch queries), backed by **15/15 passing backend integration tests** and **16/16 passing frontend unit tests**. Equally important, rigorous verification exposed concrete remediable gaps—most notably the `dept-*` vs. `school-*` star-join mismatch, unpopulated `vector(384)` embeddings, and DOI source-filter exclusions—establishing an honest, verifiable engineering baseline.

---

# Future Enhancements

1. **Star Schema Key Conformance & Full Bronze/Silver Persistence:** Align `fact_research_activity.department_id` and `dim_department` using shared integer surrogate `department_key` lookups so multi-table OLAP joins succeed cleanly; persist immutable timestamped JSONL ingestion snapshots in `bronze/` and conformed Parquet tables in `silver/`, and backfill `fact_paper_saves`, `fact_search_events`, and `dim_topic`.
2. **Dense Neural Vector Activation & Source Filter Fix:** Schedule offline `sentence-transformers/all-MiniLM-L6-v2` inference to populate `papers.embedding vector(384)` inside PostgreSQL HNSW indexes for vocabulary-mismatch recall, and expand `HybridSearchEngine` panel filters to surface `'DOI / ...'` peer-reviewed Chanakya faculty works cleanly alongside `Chanakya Repository`.
3. **Batch Unsupervised & Graph Mining Workers:** Implement scheduled Python jobs in `backend/ml/` using provisioned libraries (`scikit-learn`, `networkx`, `mlxtend`) for K-Means/Agglomerative topic clustering (validated via Silhouette score), MinHash + LSH approximate deduplication across noisy preprints, directed **PageRank** over OpenAlex citation graphs, multi-item **FP-Growth** co-save association rules, and **Isolation Forest** anomaly detection.
4. **Live DuckDB Windowed Trends & Production Security Hardening:** Replace deterministic baseline topic arrays in `TrendAndSpamDetector` with live sliding-window DuckDB SQL queries over `fact_research_activity.event_timestamp`, wire `UnifiedSearchPage` and `AdminDashboard` directly to FastAPI analytical endpoints, and enforce strict fail-closed JWT validation in `permissions.py`.

---

# References

[1] W. H. Inmon, *Building the Data Warehouse*, 4th ed. Indianapolis, IN, USA: Wiley, 2005.

[2] M. Armbrust, A. Ghodsi, R. Xin, and M. Zaharia, "Lakehouse: A new generation of open platforms that unify data warehousing and advanced analytics," in *Proc. Conf. Innovative Data Systems Research (CIDR)*, 2021.

[3] J. Han, M. Kamber, and J. Pei, *Data Mining: Concepts and Techniques*, 3rd ed. Waltham, MA, USA: Morgan Kaufmann, 2011.

[4] R. Kimball and M. Ross, *The Data Warehouse Toolkit: The Definitive Guide to Dimensional Modeling*, 3rd ed. Indianapolis, IN, USA: Wiley, 2013.

[5] S. Robertson and H. Zaragoza, "The probabilistic relevance framework: BM25 and beyond," *Foundations and Trends in Information Retrieval*, vol. 3, no. 4, pp. 333–389, 2009.

[6] Y. Koren, R. Bell, and C. Volinsky, "Matrix factorization techniques for recommender systems," *Computer*, vol. 42, no. 8, pp. 30–37, Aug. 2009.

[7] A. Z. Broder, "On the resemblance and containment of documents," in *Proc. Compression and Complexity of SEQUENCES*, Salerno, Italy, 1997, pp. 21–29.

[8] A. Gionis, P. Indyk, and R. Motwani, "Similarity search in high dimensions via hashing," in *Proc. 25th Int. Conf. Very Large Data Bases (VLDB)*, Edinburgh, UK, 1999, pp. 518–529.

[9] R. Agrawal and R. Srikant, "Fast algorithms for mining association rules in large databases," in *Proc. 20th Int. Conf. Very Large Data Bases (VLDB)*, Santiago, Chile, 1994, pp. 487–499.

[10] J. Han, J. Pei, and Y. Yin, "Mining frequent patterns without candidate generation," in *Proc. ACM SIGMOD Int. Conf. Management of Data*, Dallas, TX, USA, 2000, pp. 1–12.

[11] S. Lloyd, "Least squares quantization in PCM," *IEEE Trans. Inf. Theory*, vol. 28, no. 2, pp. 129–137, Mar. 1982.

[12] P. J. Rousseeuw, "Silhouettes: A graphical aid to the interpretation and validation of cluster analysis," *J. Comput. Appl. Math.*, vol. 20, pp. 53–65, Nov. 1987.

[13] F. T. Liu, K. M. Ting, and Z.-H. Zhou, "Isolation forest," in *Proc. 8th IEEE Int. Conf. Data Mining (ICDM)*, Pisa, Italy, 2008, pp. 413–422.

[14] N. Reimers and I. Gurevych, "Sentence-BERT: Sentence embeddings using Siamese BERT-networks," in *Proc. Conf. Empirical Methods in Natural Language Processing (EMNLP-IJCNLP)*, Hong Kong, China, 2019, pp. 3982–3992.

[15] Y. A. Malkov and D. A. Yashunin, "Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs," *IEEE Trans. Pattern Anal. Mach. Intell.*, vol. 42, no. 4, pp. 824–836, Apr. 2020.

[16] P. Lewis et al., "Retrieval-augmented generation for knowledge-intensive NLP tasks," in *Advances in Neural Information Processing Systems (NeurIPS)*, vol. 33, 2020, pp. 9459–9474.

[17] M. Raasveldt and H. Mühleisen, "DuckDB: An embeddable analytical database," in *Proc. ACM SIGMOD Int. Conf. Management of Data*, Amsterdam, Netherlands, 2019, pp. 1981–1984.

[18] S. Brin and L. Page, "The anatomy of a large-scale hypertextual web search engine," *Comput. Networks ISDN Syst.*, vol. 30, no. 1–7, pp. 107–117, Apr. 1998.

[19] Chanakya University, "Official Institutional Portal – Constituent Schools, Faculty Directory & Happenings," Bengaluru, India. Available: https://chanakyauniversity.edu.in/

---

# Appendices

## Appendix A: Database and Warehouse Schema Artifacts

- **Operational Core Schema (`supabase/migrations/20261122000000_init_schema.sql`):** Provisions PostgreSQL `vector` extension, `users`, `profiles`, `papers` (`embedding vector(384)`, stored `tsvector`, GIN + HNSW indexes), `paper_saves`, `collections`, `posts`, `comments`, `moderation_flags`, `audit_events`, Row-Level Security policies, and `hybrid_search_papers()`.
- **Institutional Provenance Schema (`supabase/migrations/20261122010000_chanakya_official_schema.sql`):** Provisions `universities`, `schools`, `departments`, `programmes`, `faculty_profiles`, `research_centres`, `announcements`, `university_events`, `publications`, `data_sources`, and `import_logs` with `source_url`, `verification_status`, and `last_verified_at`.
- **Analytical Star Schema (`backend/warehouse/duckdb/warehouse_engine.py`):** Provisions `dim_department` (6 rows), `dim_user` (6 rows), `dim_paper` (514 rows), `dim_topic` (0 rows), `fact_research_activity` (10,000 rows), `fact_paper_saves` (0 rows), `fact_search_events` (0 rows), exported as Snappy Parquet to `backend/data/lakehouse/gold/`.

## Appendix B: Data Mining Module Code Excerpt (`hybrid_search.py`)

```python
# Verbatim excerpt from backend/ml/search/hybrid_search.py (lines 15-78)
def _compute_keyword_score(self, query_tokens: List[str], text: str) -> float:
    if not query_tokens or not text:
        return 0.0
    target_tokens = self._tokenize(text)
    if not target_tokens:
        return 0.0
    matches = sum(1 for q in query_tokens if q in target_tokens)
    return matches / (len(query_tokens) + 0.1)

def _compute_semantic_score(self, query_tokens: List[str], text: str) -> float:
    if not query_tokens or not text:
        return 0.0
    target_tokens = set(self._tokenize(text))
    intersection = set(query_tokens).intersection(target_tokens)
    if not intersection:
        return 0.0
    return len(intersection) / math.sqrt(len(query_tokens) * len(target_tokens))

# Hybrid weighting inside search_unified():
final_score = (
    0.35 * title_kw +
    0.25 * abs_kw +
    0.20 * semantic +
    0.10 * min(int(p.get("citation_count", 0)) / 500.0, 1.0) +
    0.10 * max(0.0, (int(p.get("year", 2024)) - 2020) / 7.0)
)
```

## Appendix C: Complete REST API Endpoints Matrix (`/api/v1`)

| Prefix | Verified Routes | Subsystem |
| :--- | :-------------------------------------------- | :---: |
| `/auth` | `POST /login`, `POST /register`, `GET /me`, `POST /refresh`, `POST /logout` | `F1` |
| `/users`, `/admin/users` | `GET /`, `GET /{id}`, `PATCH /me`, `POST /me/avatar`, `POST/DELETE /{id}/follow`, admin `DELETE /{id}`, `PATCH /{id}/role`, `PATCH /{id}/status` | `F1` |
| `/papers`, `/library` | `GET /papers`, `GET /papers/{id}`, `POST /papers/import`, `POST/DELETE /papers/{id}/save`, `GET/POST /library/collections` | `F3`, `F4` |
| `/posts` | `GET /`, `POST /`, `POST /upload-image`, `GET/DELETE /{id}`, `POST /{id}/comments`, `POST /{id}/upvote`, `POST /{id}/report` | `F2` |
| `/search` | `POST /` (keyword/semantic/hybrid 4-panel response), `GET /suggestions`, `GET /history` | `F5` |
| `/recommendations` | `GET /papers`, `GET /members`, `GET /papers/{id}/also-saved`, `POST /feedback` | `F6` |
| `/trends` | `GET /`, `GET /admin/flags`, `POST /admin/flags/{id}/review` | `F7` |
| `/assistant` | `POST /chat`, `GET /conversations/{conv_id}` | `F8` |
| `/admin/analytics` | `GET /overview`, `/departments`, `/topics`, `/collaboration`, `/export` (CSV), `POST /export-parquet` | `F9` |
| `/university` | `GET /info`, `/schools`, `/departments`, `/programmes`, `/centres`, `/faculty-directory`, CRUD `/announcements`, `/sync-official-news` | `F4` |

## Appendix D: Reproducibility & Local Setup Commands

```bash
# 1. Backend Environment, FastAPI Server (:8000) & Pytest Suite
cd /Users/vemanahemanthbabu/Documents/datamining/backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
PYTHONPATH=. uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
PYTHONPATH=. pytest tests/test_backend.py -v

# 2. Frontend Client (:3000), Vitest Suite & Production Build
cd /Users/vemanahemanthbabu/Documents/datamining
npm install
npm run dev
npm test -- --run
npm run build

# 3. Containerized Multi-Service Deployment
docker-compose up --build -d
```

## Appendix E: Automated Verification Test Case Matrix

- **Backend Integration (`tests/test_backend.py` — 15 Passed, `18.66s`):** `test_health_and_root`, `test_auth_all_four_roles`, `test_users_directory`, `test_papers_and_save`, `test_community_post_and_upvote`, `test_f5_unified_search_four_panels`, `test_f6_recommendations`, `test_f7_trends_and_spikes`, `test_f8_research_assistant_rag`, `test_f9_warehouse_analytics_and_csv_export`, `test_post_image_upload_and_delete_cleanup`, `test_user_profile_avatar_upload_and_patch`, `test_official_chanakya_university_endpoints`, `test_admin_user_deletion_and_controls`, `test_admin_news_and_announcements_lifecycle`.
- **Frontend Unit & Component (`tests/store.test.ts` & `tests/components.test.tsx` — 16 Passed, `939ms`):** Role switching, save/upvote toggles, collection management, assistant citations, `RoleBadge`, `PaperCard`, `PostCard`, `PostImageGallery`, `ProfilePhotoEditModal`, `UniversityNewsSection`, `ChanakyaSocialFollow`.

## Appendix F: Demonstration Screenshots Checklist

`[TO BE PROVIDED]` — Attach runtime UI captures from `http://localhost:3000` and OpenAPI Swagger output (`http://localhost:8000/docs`) prior to binding:

1. Unified 4-Panel Research Search View (`/search`)
2. Institutional Analytics Dashboard & Department Collaboration Charts (`/admin/analytics`)
3. Personalized Recommendations & Co-Save Cards (`/recommendations`)
4. Topic Velocity Spikes & Moderation Watchdog (`/trends`, `/admin/monitoring`)
5. Grounded RAG Research Assistant Passages (`/assistant`)
