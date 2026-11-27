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

Multidisciplinary universities generate diverse scholarly artifacts spanning external open-access publications, preprints, institutional announcements, faculty directories, academic discussions, and member engagement logs. Because these knowledge streams typically remain fragmented across external repositories (arXiv, OpenAlex, Semantic Scholar, Crossref) and isolated departmental bookmarks, scholars lack unified discovery and institutional administrators lack quantitative visibility into emerging topics and cross-school collaboration. **Chanakya Research Commons** addresses these challenges through an end-to-end **Data Warehousing (OLAP)** and **Data Mining** platform built for Chanakya University's six constituent academic schools and nine required functional subsystems (`F1`–`F9`), deployed live at `https://chanakya-research-commons-dmw-proje.vercel.app`.

The implemented system cleanly separates high-concurrency **Online Transaction Processing (OLTP)** persistence—modeled in a 19-table **Supabase PostgreSQL (`pgvector`)** SQL migration schema and executed with an ACID operational repository (`operational_store.json`, 1.19 MB)—from embedded columnar **Online Analytical Processing (OLAP)** driven by **DuckDB** (`warehouse.duckdb`, 5.52 MB) and Snappy-compressed **Apache Parquet** tables structured across an active **Bronze–Silver–Gold Medallion Lakehouse** (`8` Bronze raw XML/JSON captures, `papers_silver.parquet` at 23.1 KB, and `4` Gold Star-Schema Parquet tables). A dual-track ingestion architecture unifies live **WordPress REST API** polling from the official university portal (`https://chanakyauniversity.edu.in/wp-json/wp/v2/posts`) and live **arXiv / OpenAlex / Crossref** scholarly retrieval (`scholarly_fetcher.py`) with canonical institutional metadata (`514` papers, `59` authenticated profiles across `6` schools and `21` departments, `20` verified public faculty profiles, `30` live university announcements, `322` active paper saves, `59` member follow sets, and `2,089` curated 60-day DuckDB warehouse activity events, with automatic `10,000`-row cold-start bootstrapping on stateless deployments).

Over this curated warehouse, four active data mining modules operate: (1) a four-panel **Hybrid Search Engine v2** (`HybridSearchEngine`) uniting **MinHash (64 hashes) + Locality-Sensitive Hashing (16×4 bands)** duplicate entity resolution (`F1 = 0.952` vs. `0.182` exact DOI), power-iteration **Citation Graph PageRank** (`d = 0.85`), IDF-weighted BM25 lexical scoring, and domain-expanded TF-IDF cosine similarity (`P@5 = 0.420`, `P@10 = 0.350`, `MRR = 0.917`, `nDCG@10 = 0.718` in `11.0 ms` vs. keyword baseline `147.7 ms`); (2) a **Recommender Engine** (`RecommenderEngine`) executing User-User Jaccard **Collaborative Filtering** (`nDCG@5 = 0.277` vs. popularity `0.031`), intra/cross-school collaborator matchmaking, and co-save **Association Rule Mining** (`50` evaluated rules, mean Lift `2.239`, mean Confidence `0.515`); (3) a **Live Sliding-Window Trend and Anomaly Detector** (`TrendAndSpamDetector`) querying DuckDB time windows for Poisson-approximated Z-score topic bursts (`F1 = 0.800`) and real-time moderation anomaly flags (`F1 = 1.000`); and (4) a citation-grounded **Retrieval-Augmented Generation (RAG)** assistant (`ResearchAssistantRAG`) integrating Google Gemini API synthesis (`gemini-3.6-flash`) with deterministic extractive abstract fallback. Empirical DuckDB OLAP evaluation confirms sub-2 ms latencies (**0.40–1.29 ms** across all five queries, including conformed 5-department `StarJoin` in `0.69 ms` and 3-level OLAP Drill-Down in `2.86 ms`). Both automated regression suites—**24/24 backend pytest integration tests** and **17/17 frontend Vitest unit tests**—pass without errors alongside a clean Vite/TypeScript production build (`2,045` modules).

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
| **Figure 8** | Multi-Stage Exact DOI + MinHash/LSH Entity Resolution Workflow | 30 |
| **Figure 9** | Integrated Data Mining Pipeline & Feature Transformation Flow | 32 |
| **Figure 10** | Four-Panel Hybrid Search Ranking & Cache Architecture (`HybridSearchEngine`) | 33 |
| **Figure 11** | Multi-Strategy Recommendation & Co-Save Mining (`RecommenderEngine`) | 34 |
| **Figure 12** | Topic Velocity Z-Score Spike Pipeline & Department Co-Occurrence Topology | 37 |
| **Figure 13** | Citation-Grounded RAG Assistant Architecture (`ResearchAssistantRAG`) | 38 |
| **Figure 14** | Measured DuckDB OLAP Latencies (5-Run Mean/Min) & Department Activity Volume | 44 |
| **Figure 15** | IR Benchmark (Keyword vs. Hybrid v2) & Live DuckDB Sliding-Window Z-Scores | 45 |

### List of Tables

| Table | Description | Page |
| :--- | :--- | :---: |
| **Table 1** | Comparison of Fragmented University Silos vs. Chanakya Research Commons | 10 |
| **Table 2** | Mapping of Problem Statement Subsystems (`F1`–`F9`) to Code Modules | 12 |
| **Table 3** | Hardware, Software, and Runtime Stack Specifications | 13 |
| **Table 4** | Eight-Layer Architecture Mapping Across Implemented Codebase Files | 16 |
| **Table 5** | Implemented Operational Store vs. Analytical DuckDB Warehouse Comparison | 20 |
| **Table 6** | Fact and Dimension Grain Definitions: Conformed DuckDB Tables & Extensions | 22 |
| **Table 7** | Slowly Changing Dimension (SCD) Policy Specification | 23 |
| **Table 8** | Feature Engineering Transformations Across Active Mining Engines | 32 |
| **Table 9** | Algorithm Implementation Status, Complexity, and Verification Matrix | 39 |
| **Table 10** | Verified Dataset Inventory vs. Problem Statement Targets | 42 |
| **Table 11** | Data Quality Completeness & Duplicate Audit on 514 Canonical Papers | 43 |
| **Table 12** | Measured DuckDB Warehouse Query Latencies (5-Run Benchmark & OLAP Drill-Down) | 43 |
| **Table 13** | Quantitative IR Search, MinHash Dedup & CF Recommender Benchmark Results | 45 |
| **Table 14** | Measured Live DuckDB Sliding-Window Trend Velocity & Anomaly F1 Outputs | 47 |
| **Table 15** | Architectural Resolution & Implementation Status Audit Matrix | 48 |
| **Table 16** | Backend Pytest (24/24) & Frontend Vitest (17/17) Validation Summary | 49 |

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

1. **Full-Stack Role-Aware Web Platform (`F1`–`F3`):** Construct a functional React 18 + FastAPI web application supporting four authenticated roles via a unified Single Sign-On portal (`AuthPage.tsx` with password & Supabase Mail OTP login and automatic role routing), academic profiles, discussion feeds (`personalized`, `following`, `popular`) with nested comments and multi-photo R2/disk storage, personal collections with persistent notes, and a shared university catalog while keeping official public faculty directories isolated from automatic login account creation.
2. **Unified OLTP and OLAP Data Layer (`F4`, `F9`):** Design and implement a decoupled persistence architecture pairing a normalized relational schema (Supabase PostgreSQL + local ACID JSON store) with an analytical **DuckDB** star schema and Snappy-compressed **Apache Parquet** tables persisted across **Bronze**, **Silver**, and **Gold** Medallion Lakehouse tiers (`backend/data/lakehouse/`).
3. **Institutional & Scholarly ETL/ELT Integration:** Build automated and batch synchronization pipelines integrating verified official Chanakya University structures (leadership, 6 schools, 21 departments, 26 programmes, 8 centres, 20 faculty profiles, and live WordPress news) alongside live **arXiv / OpenAlex / Crossref** paper import and incremental batch ingestion (`scholarly_fetcher.py`, `transform_silver.py`) over a 514-paper canonical scholarly corpus with full provenance fields.
4. **Integrated Data Mining Engines (`F5`–`F8`):** Implement operational runtime modules inside the FastAPI backend for **MinHash + LSH** approximate entity resolution and **Citation PageRank** graph authority (`citation_rank.py`), multi-panel hybrid retrieval (`HybridSearchEngine`), User-User Jaccard **Collaborative Filtering**, collaborator matchmaking, and co-save **Association Rule Mining** (`RecommenderEngine`), live DuckDB sliding-window topic velocity and moderation anomaly flagging (`TrendAndSpamDetector`), and citation-grounded RAG powered by Google Gemini with extractive fallback (`ResearchAssistantRAG`).
5. **Empirical Quantitative Evaluation & Verification:** Benchmark DuckDB OLAP latencies and 3-level drill-down queries, automated Information Retrieval relevance (`Precision@K`, `MRR`, `nDCG@10`), MinHash deduplication F1, Collaborative Filtering holdout nDCG@5, association rule Lift/Confidence, anomaly/spike F1 (`backend/scripts/run_evaluation.py`), and end-to-end automated `pytest` (24/24) and `Vitest` (17/17) test suites.

---

# Existing System

Prior to Chanakya Research Commons, literature management and institutional research tracking across academic departments relied on disconnected general-purpose tools and static websites. Researchers query Google Scholar, arXiv, or PubMed individually inside personal browser tabs, save PDFs to unindexed local folders, and coordinate lab reading lists via ad-hoc chat groups or spreadsheets. Similarly, institutional university happenings, school announcements, and faculty publications appear across static CMS pages without programmatic search fusion, author-topic co-occurrence graphs, or longitudinal analytics.

| Evaluation Dimension | Existing Fragmented Workflow | Proposed Chanakya Research Commons |
| :--- | :--- | :--- |
| **Search & Discovery** | Separate searches across arXiv, OpenAlex, Semantic Scholar, and internal sites | Single unified 4-panel query fusing BM25, TF-IDF cosine, and Citation PageRank across papers, library, scholars, and posts |
| **Duplicate Resolution** | Manual identification of identical preprints and journal DOIs across portals | Automated Normalized DOI collision + **MinHash (64 hashes) / LSH (16×4 bands)** shingle verification (`F1 = 0.952`) |
| **Institutional Memory** | Private bookmarks lost when cohorts graduate | Shared university library (`322` saves in `db.saves`, collections, persistent paper notes) and DuckDB historical event logs |
| **Topic & Trend Visibility** | Lagging manual spreadsheet counts across annual reviews | Sub-2 ms DuckDB sliding-window `GROUP BY` school/topic aggregations + Poisson Z-score spikes (`ACCELERATING`, `RISING`, `STEADY`) |
| **Official Portal Integration** | Stale manual announcements requiring developer edits | Non-blocking 15-minute WordPress REST API sync + live arXiv/OpenAlex/Crossref ingestion with Bronze/Silver/Gold persistence |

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
| **F1: Accounts & Profiles** | 4 roles (`student`, `faculty`, `researcher`, `admin`), SSO login, OTP, follow graph, admin controls | `auth.py`, `users.py`, `permissions.py`, `security.py`, `email_otp_service.py`, `AuthPage.tsx`, `SupabaseCallbackPage.tsx` | **Active:** Single Sign-On portal (auto role routing, no role picker), Supabase Mail OTP + password reset, `59` pre-built institutional/demo users, strict fail-closed HTTP 401 JWT enforcement, topic follows (`/me/topics`), avatar + 400px thumb. |
| **F2: Posts & Discussions** | Tagged posts, paper/link attachments, multi-photo upload, nested comments, upvotes, ranked feeds | `posts.py`, `r2_storage.py`, `CommunityPage.tsx`, `PostCard.tsx`, `PostImageGallery.tsx` | **Active:** `personalized` / `following` / `popular` feed ranking (`posts.py`), multi-image upload (JPG/PNG/WebP/GIF ≤ 10 MB), Pillow validation, R2/local cleanup, nested comments, reporting. |
| **F3: Shared Library** | Save/unsave items, personal collections, persistent notes, import via DOI/arXiv ID | `papers.py`, `library.py`, `LibraryHomePage.tsx`, `LibraryActionPages.tsx`, `PaperDetailsPage.tsx` | **Active:** `514` indexed papers, `322` active saves across `59` users, collections (`POST/DELETE /collections/{id}/papers`), persistent paper notes (`PATCH /library/papers/{id}/notes`), live arXiv/Crossref import. |
| **F4: External Ingestion** | Scholarly metadata & university feeds, Bronze/Silver/Gold lineage, incremental batch sync | `official_sync_service.py`, `scholarly_fetcher.py`, `transform_silver.py`, `quality_checks.py`, `papers.py` (`/import`, `/ingest-batch`) | **Active:** 900s WordPress news daemon + live **arXiv / OpenAlex / Crossref** fetchers archiving `8` raw Bronze XML/JSON captures, Silver Parquet deduplication (`papers_silver.parquet`), completeness scoring, and Gold Parquet promotion. |
| **F5: Unified Search** | Single query returning 4 panels (`external_papers`, `university_library`, `members`, `posts`) | `hybrid_search.py`, `citation_rank.py`, `search.py`, `UnifiedSearchPage.tsx` | **Active (v2 Engine):** **MinHash (64 hashes) + LSH (16×4)** entity resolution, **Citation PageRank** (`d=0.85`), IDF-weighted BM25 + TF-IDF cosine, `'DOI / ...'` faculty work visibility fixed, 300s Redis cache. |
| **F6: Recommendations** | Papers to read, peer collaborators, "members who saved also saved", cold-start defaults | `recommender.py`, `recommendations.py`, `RecommendationsPage.tsx`, `PaperDetailsPage.tsx` | **Active:** Hybrid User-User Jaccard Collaborative Filtering + Content Interest + Cold-Start fallback (`recommend_papers`), cross-dept collaborator matching with self-dedup, Support/Confidence/Lift co-save rules (`50` rules, Lift `2.239`). |
| **F7: Trends & Monitoring** | Sliding-window trending topics, spike alerts, admin spam/anomaly review queue | `trend_detector.py`, `trends.py`, `TrendsPage.tsx`, `AdminManagementPages.tsx` | **Active (Live DuckDB):** Dynamic SQL sliding-window velocity + Poisson Z-score spikes (`Z ≥ 2.0` & `growth ≥ 100%`) + real-time `SPAM_BURST`, `ANOMALOUS_SEARCH_VOLUME`, and `DUPLICATE_PAPER_CLUSTER` detection (`F1 = 1.000`). |
| **F8: Research Assistant** | Plain-language Q&A grounded in retrieved corpus passages with numbered citations | `research_assistant.py`, `assistant.py`, `ResearchAssistantPage.tsx` | **Active (Gemini + Fallback):** Keyword abstract retrieval + numbered `[1]`–`[3]` DOIs + sliced passages synthesized via **Google Gemini API** (`gemini-3.6-flash` / fallback models) with offline `Chanakya-RAG-Grounded-v1.2` synthesis. |
| **F9: Institutional Analytics** | Department rankings, OLAP drill-down, cross-school collaboration, CSV/Parquet export | `warehouse_engine.py`, `analytics.py`, `AdminDashboard.tsx`, `AdminManagementPages.tsx` | **Active (DuckDB Star Schema):** Conformed `dept-*` join keys (`5` departments matched cleanly), 3-level **OLAP Drill-Down** (`/admin/analytics/drilldown`), Batch Ingestion button, live CSV/Parquet exports, R2 sync. |

*Table 2: Mapping of Problem Statement Subsystems (`F1`–`F9`) to Implemented Code Modules.*

### 1.2 Non-Functional Requirements

- **Analytical & Search Latency:** Columnar DuckDB OLAP aggregations over warehouse activity facts complete in **under 5 ms** locally (**0.40–1.29 ms** measured), and unified 4-panel hybrid searches across `514` papers resolve in **11.0 ms** uncached (sub-5 ms on Redis cache hit).
- **Resilience & Offline Reproducibility:** Unavailability of external cloud credentials (Supabase, Upstash Redis, Cloudflare R2, Gemini API) triggers deterministic local fallbacks (`operational_store.json`, in-memory TTL cache, `/storage/local/` filesystem storage, `Chanakya-RAG-Grounded-v1.2`, and 10,000-row cold-start DuckDB seeding on ephemeral serverless hosts).
- **Data Provenance & Security:** Official institutional entities carry `source_url`, `verification_status`, and `last_verified_at`; passwords use salted PBKDF2-HMAC-SHA256 (100,000 rounds); `get_current_user()` strictly rejects missing/invalid Bearer tokens with HTTP 401; binary photo uploads enforce MIME allow-lists, ≤ 10 MB ceilings, and Pillow verification (`im.verify()`); and transient HTTP failures during external sync never purge previously verified institutional records.

### 1.3 Hardware, Software, and External Interface Specifications

| Layer / Resource | Development & Evaluation Runtime (Verified) | Containerized / Production Specification |
| :--- | :--- | :--- |
| **Hardware Platform** | Apple Silicon ARM64 / x86_64 CPU, 8+ GB RAM, 10 GB SSD | Vercel Edge + Serverless ASGI (`api/index.py`) or `docker-compose.yml` (`full` profile) |
| **Backend Runtime** | Python 3.14.6 (`backend/.venv`), FastAPI >= 0.115.0, Uvicorn ASGI | Containerized Python + Uvicorn workers (`docker-compose.yml`) |
| **Warehouse & Mining Stack** | DuckDB >= 1.0.0, PyArrow >= 17.0.0, Pandas >= 2.2.0, NumPy >= 1.26.0, scikit-learn >= 1.5.0, NetworkX >= 3.3 | DuckDB Star Schema + Bronze/Silver/Gold Parquet Lakehouse + Pure-Python MinHash/PageRank/CF |
| **Operational DB & Cache** | `operational_store.json` (`1.19 MB`) + in-memory TTL cache | Supabase PostgreSQL 16 (`pgvector`, Mail OTP Auth) + Redis 7 / Upstash REST |
| **Object Storage & Media** | Local `storage_r2_fallback` + Pillow thumbnailer (400×400) | Cloudflare R2 (S3 via `boto3`) or self-hosted MinIO (`minio/minio:latest`) |
| **Frontend Client** | Node.js, React 18.3.1, TypeScript 5.7.2, Vite 6.4.6, Recharts 2.15.0 | Vercel static edge bundle (`npm run build` -> `dist/`, `2,045` modules) |

*Table 3: Hardware, Software, and Runtime Stack Specifications.*

---

# Methodology and Design

Project development followed an **Iterative Data-Centric Engineering Methodology** organized across five sequential phases connecting database design to quantitative evaluation:

1. **Domain & Schema Modeling:** Translating subsystems `F1`–`F9` into normalized OLTP PostgreSQL entities (`users`, `profiles`, `papers`, `paper_saves`, `collections`, `posts`, `comments`) paired with an analytical Kimball **Star Schema** (`dim_department`, `dim_user`, `dim_paper`, `dim_topic`, `fact_research_activity`, `fact_paper_saves`, `fact_search_events`).
2. **Baseline Corpus & Ground-Truth Seeding:** Executing `backend/seed/synthetic_generator.py` and `backend/scripts/seed_lakehouse_and_interactions.py` to generate a reproducible baseline exceeding problem-statement minimums (`514` canonical papers, `59` authenticated profiles across constituent departments, `322` department-aligned library saves, `59` follow sets, and `2,089` curated 60-day DuckDB activity events) while deliberately planting duplicate DOI/title clusters and annotated IR/CF/anomaly holdout sets (`backend/data/ground_truth/evaluation_benchmark.json`).
3. **Authentic Institutional Integration & Sanitization:** Replacing placeholder university descriptions via `backend/scripts/import_chanakya_official.py`, `OfficialNewsSyncService` (`backend/app/services/official_sync_service.py`), and `scholarly_fetcher.py`, establishing authentic metadata for Chanakya University's 6 constituent schools, 21 departments, 26 programmes, 8 centres, 20 faculty directory profiles (strictly decoupled from user credentials), 30 live WordPress news posts with cached local images, and live arXiv/OpenAlex/Crossref Bronze→Silver→Gold pipelines.
4. **Data Mining Engine Construction:** Implementing runtime engines in `backend/ml/` and `backend/rag/` (`HybridSearchEngine`, `resolve_and_merge_duplicates`, `compute_citation_pagerank`, `RecommenderEngine`, `TrendAndSpamDetector`, `ResearchAssistantRAG`) exposed over typed FastAPI endpoints under `/api/v1/*`.
5. **Quantitative Benchmarking & Automated Testing:** Executing `backend/scripts/run_evaluation.py` alongside 5-run DuckDB OLAP timings (`P@5`, `P@10`, `MRR`, `nDCG@10`, MinHash `F1`, Collaborative Filtering `nDCG@5`, Association Rule Lift, and Spam/Trend `F1`), plus **24/24 backend pytest** and **17/17 frontend Vitest** verification checks.

---

# System Architecture

Chanakya Research Commons implements an **eight-layer decoupled architecture** isolating user-facing CRUD transactions from analytical SQL scans and mining inference. Figure 1 illustrates the complete end-to-end flow linking the React browser client, FastAPI security/API gateway, operational persistence, external news/scholarly ingestion, DuckDB + Parquet analytical storage, and downstream data mining engines.

![Overall Eight-Layer System Architecture](docs/diagrams/fig_01.png){ width=96% }

*Figure 1: Overall Eight-Layer System Architecture of Chanakya Research Commons.*

To clarify concrete workspace realization, Table 4 maps each of the eight conceptual layers to exact files inspected in the repository.

| Architectural Layer | Functional Responsibility | Verified Codebase Modules |
| :--- | :------------------------ | :------------------------------ |
| **1. Presentation Layer** | Role-scoped dashboards, single SSO login portal, 4-panel search UI, adaptive image gallery, Recharts visualizations | `src/pages/`, `src/pages/auth/AuthPage.tsx`, `PostImageGallery.tsx`, `ChanakyaSocialFollow.tsx` |
| **2. Application & API Gateway** | REST validation, request tracing (`X-Request-ID`, `X-Process-Time-Ms`), strict fail-closed RBAC & Vercel serverless adapter | `backend/app/main.py`, `api/index.py`, `app/api/v1/router.py`, `app/core/permissions.py`, `security.py` |
| **3. Caching & Object Storage** | Search/trend REST response caching (120–600s TTL), binary image validation, PDF upload & 400×400 thumbs | `app/infrastructure/cache/upstash_cache.py`, `storage/r2_storage.py`, `api/v1/storage.py` |
| **4. Operational Persistence Layer** | ACID dictionaries (`operational_store.json`), audit trail (`222` records), outbox (`65`), Supabase Auth/Sync | `app/infrastructure/database/repository.py`, `services/email_otp_service.py`, `supabase/migrations/` |
| **5. Data Ingestion & Sync Layer** | 900s WordPress REST daemon, live **arXiv / OpenAlex / Crossref** fetchers, official & cohort seeders | `services/official_sync_service.py`, `pipelines/ingestion/scholarly_fetcher.py`, `scripts/seed_lakehouse_and_interactions.py` |
| **6. Data Preprocessing Layer** | HTML entity unescaping, regex cleaning, Silver MinHash/LSH dedup, quality completeness checks, PIL validation | `pipelines/silver/transform_silver.py`, `pipelines/data_quality/quality_checks.py`, `ml/graph_analysis/citation_rank.py` |
| **7. Lakehouse & OLAP Warehouse** | Bronze XML/JSON captures, Silver Parquet (`papers_silver.parquet`), DuckDB Star Schema, Gold Parquet, 3-level drill-down | `backend/warehouse/duckdb/warehouse_engine.py`, `data/warehouse.duckdb`, `lakehouse/{bronze,silver,gold}/` |
| **8. Data Mining & BI Analytics** | MinHash+PageRank hybrid search, Jaccard CF & Lift association rules, sliding-window Z-scores, Gemini RAG, CSV export | `ml/search/hybrid_search.py`, `ml/recommendations/recommender.py`, `ml/anomaly_detection/trend_detector.py`, `rag/research_assistant.py`, `api/v1/analytics.py` |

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

While the operational store serves single-record REST requests (`GET /papers/{id}`, `POST /posts`), institutional intelligence queries—such as ranking departments with conformed Star Schema joins, running 3-level OLAP drill-downs (`University -> Department -> Topic -> Member`), isolating cross-school co-occurrence networks, and exporting aggregate research telemetry—require sequential columnar scans across historical events. Executing such multi-way groupings directly on operational row-oriented JSON or OLTP tables introduces unnecessary memory contention. Therefore, `WarehouseEngine` (`backend/warehouse/duckdb/warehouse_engine.py`) implements an embedded vectorized **DuckDB** data warehouse (`backend/data/warehouse.duckdb`, `5,517,312` bytes) exporting portable **Apache Parquet** columnar artifacts into `backend/data/lakehouse/gold/` (alongside `papers_silver.parquet` in `silver/` and raw captures in `bronze/`). Concurrency collisions during simultaneous server execution and pytest test runs are guarded cleanly by an `except (duckdb.IOException, OSError)` fallback that opens a sandboxed `:memory:` DuckDB instance seamlessly, while `ensure_populated()` bootstraps a `10,000`-row warehouse automatically on ephemeral serverless deployments (Vercel). Table 5 contrasts the two implemented tiers.

| Architectural Dimension | Operational Tier (`OperationalDatabase`) | Analytical Warehouse (`WarehouseEngine` DuckDB) |
| :--- | :--- | :--- |
| **Storage Format** | Keyed JSON store (`operational_store.json`, 1.19 MB) / Supabase PostgreSQL | Embedded Columnar DuckDB (`warehouse.duckdb`, 5.52 MB) + Snappy Parquet |
| **Primary Data Model** | Normalized domain dictionaries & relational SQL tables (`3NF`) | Denormalized **Star Schema** (`fact_research_activity` + 4 populated `dim_*`) |
| **Granularity** | Current mutable entity state (`514` papers, `59` users, `322` saves, `30` news) | Curated 60-day historical activity facts (`2,089` local events; `10,000` cold-start fallback) |
| **Query Mechanics** | Key lookup, filter iteration, HTTP mutations | Vectorized columnar scans, conformed star joins, 3-level drill-down, paper-pair self-joins |
| **Typical Operation** | `POST /api/v1/posts`, `PATCH /library/papers/{id}/notes` | `JOIN dim_department`, `/admin/analytics/drilldown`, `COPY ... (FORMAT PARQUET)` |

*Table 5: Implemented Operational Store vs. Analytical DuckDB Warehouse Comparison.*

### 2.2 Dimensional Model: Fact Tables, Dimension Tables, and Star Schema

Following Kimball dimensional modeling [4], the analytical warehouse centers high-volume event tables surrounded by single-hop denormalized dimension tables, illustrated in Figure 4.

![Analytical Data Warehouse Star Schema in DuckDB](docs/diagrams/fig_04.png){ width=94% }

*Figure 4: Analytical Data Warehouse Star Schema (`warehouse.duckdb` Fact & Dimension Model).*

**Star Schema vs. Snowflake Schema Choice:** Rather than normalizing `dim_department` into child sub-tables (`dim_school`, `dim_campus`) or `dim_paper` into `dim_source` and `dim_year` under a Snowflake schema, `WarehouseEngine` preserves flat star dimensions (`dim_department` stores conformed `dept-*` keys alongside `name` and `school` directly). On university-scale dimension tables (< 10⁴ rows), DuckDB automatically applies lightweight dictionary compression on repeated strings in columnar blocks, eliminating multi-hop dimension join overhead during BI aggregations while keeping storage overhead minimal (`dim_department.parquet` occupies only `1,277 bytes`).

Table 6 establishes the exact granularity, primary/foreign keys, and verified runtime row counts across every implemented and proposed warehouse table.

| Table Name | Role | Status in DuckDB | Schema Grain & Key Columns | Verified Rows |
| :--- | :--- | :--- | :------------------------- | :---: |
| `dim_department` | Dimension | **Populated** | 1 row per conformed department (`PK: department_key`, `department_id` `dept-*`, `name`, `school`) | **6** |
| `dim_user` | Dimension | **Populated** | 1 row per auth user (`PK: user_key`, `user_id`, `name`, `role`, `department_id`) | **59** |
| `dim_paper` | Dimension | **Populated** | 1 row per canonical paper (`PK: paper_key`, `paper_id`, `title`, `year`, `primary_source`, `citation_count`) | **514** |
| `dim_topic` | Dimension | **Populated** | 1 row per curated topic (`PK: topic_key`, `name`, `category`) | **8** |
| `fact_research_activity` | Fact | **Populated** | 1 row per user-paper-topic event (`PK: activity_key`, `user_id`, `department_id`, `paper_id`, `topic_name`, `event_type`, `event_timestamp`, `activity_count`) | **2,089** |
| `fact_paper_saves` | Fact | **DDL Only** | 1 row per save action (`PK: save_key`, `user_id`, `paper_id`, `saved_at`; saves routed via `fact_research_activity` & JSON) | **0** |
| `fact_search_events` | Fact | **DDL Only** | 1 row per search query (`PK: event_id`, `user_id`, `query`, `mode`, `results_count`, `searched_at`; logged via `search_history` & activity facts) | **0** |
| `dim_author`, `dim_date`, `fact_citation`, `fact_post_engagement` | Extension | **Proposed** | Disambiguated authors, calendar hierarchies, paper-to-paper citation edges, engagement metrics | *Design Spec* |

*Table 6: Fact and Dimension Grain Definitions: Conformed DuckDB Tables & Extensions.*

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

Following Databricks Medallion Lakehouse architecture [2], `backend/app/config.py` provisions three physical Lakehouse directories (`BRONZE_DIR`, `SILVER_DIR`, and `GOLD_DIR` inside `backend/data/lakehouse/`), depicted conceptually in Figure 5, all actively populated by the ingestion and warehouse pipelines (`scholarly_fetcher.py`, `transform_silver.py`, `warehouse_engine.py`).

![Bronze-Silver-Gold Medallion Lakehouse Architecture](docs/diagrams/fig_05.png){ width=94% }

*Figure 5: Bronze–Silver–Gold Medallion Lakehouse Storage Topology (conceptually illustrated; active runtime tiers expanded to 8 Bronze raw captures, Silver `papers_silver.parquet`, and 59-user / 8-topic Gold tables).*

1. **Bronze Layer (Raw Landing — 8 Files on Disk):** Preserves unmodified external API payloads and catalog snapshots (`4` raw arXiv Atom XML feeds `arxiv_*.xml` at `7,117 B` each, `3` raw OpenAlex JSON pages `openalex_*.json` at `52,027 B` each, and `catalog_snapshot_seed_v2.json` at `71,018 B`) alongside `65` tracked domain outbox events (`db.outbox_events`).
2. **Silver Layer (Cleaned, Conformed & Deduplicated — `papers_silver.parquet`, `23,120 B`):** Produced by `clean_and_promote_to_silver()` (`backend/pipelines/silver/transform_silver.py`), normalizing whitespace, validating years/authors, running **MinHash + LSH** entity deduplication, computing field completeness via `run_paper_quality_checks()` (`quality_checks.py`), and persisting cleaned records to `backend/data/lakehouse/silver/papers_silver.parquet`.
3. **Gold Layer (Curated Star Schema & Columnar Parquet — 4 Files on Disk):** Materialized via `warehouse.export_lakehouse_parquet()` into `backend/data/lakehouse/gold/` (`dim_department.parquet`: 6 rows / `1,277 B`; `dim_user.parquet`: 59 rows / `2,754 B`; `dim_paper.parquet`: 514 rows / `16,663 B`; and `fact_research_activity.parquet`: `2,089` rows / `23,841 B`) with optional Cloudflare R2 object mirror sync (`POST /api/v1/storage/sync-lakehouse`).

### 2.5 OLAP Cube Operations Supported

The analytical warehouse enables interactive **OLAP operations** exposed via `/api/v1/admin/analytics/*` and rendered via Recharts dashboards:

- **Roll-Up:** Aggregates atomic event timestamps up to conformed departments (`dept-cse`, `dept-bio`, `dept-hss`, `dept-mgmt`, `dept-iks`) and institution-wide totals (`overview` KPI counts).
- **Three-Level Interactive Drill-Down (`/admin/analytics/drilldown`):** Navigates dynamically from **Level 1** (`University -> Department Rankings`, 5 active departments) down to **Level 2** (`Department -> Topic Breakdown`, e.g., `9` topics inside `dept-cse`) and **Level 3** (`Department + Topic -> Member Engagement`, up to `20` active scholars ranked by interactions, saves, and posts).
- **Slice & Dice:** Isolates sliding-window subsets (`7d`, `30d`, `90d`, `6mo` via DuckDB `NOW() - INTERVAL '{days} DAY'`) and conditional event counts (`SUM(CASE WHEN event_type = 'paper_save' THEN 1 ELSE 0 END)`).
- **Co-Occurrence Pivoting & Materialized Export:** Executes symmetric paper-ID self-joins (`a1.paper_id = a2.paper_id`) generating `10` cross-department collaboration pairs exported on demand to RFC 4180 CSV (`/export`) and Gold Parquet (`/export-parquet`).

---

# Data Collection and Integration

Chanakya Research Commons unifies internal operational events with external institutional and scholarly metadata streams, illustrated in Figure 6.

![Multi-Source Data Collection and Integration Flow](docs/diagrams/fig_06.png){ width=90% }

*Figure 6: Multi-Source Data Collection & Integration Flow (Internal + External Streams).*

### Integrated Source Inventory

1. **Official University Web & Directory Integration (`https://chanakyauniversity.edu.in/`):** Implemented in `backend/scripts/import_chanakya_official.py` and `backend/app/services/official_sync_service.py`, integrating verified metadata for `univ-chanakya-01`, **6 constituent schools**, **21 academic departments**, **26 UG/PG/Doctoral programmes**, **8 Centres of Excellence & Endowed Chairs**, **20 public faculty profiles** (linking official photos in `public/official/faculty/`), and **30 live campus news announcements** with local imagery cached under `public/official/news/`.
2. **Canonical Scholarly Bibliographic Corpus (514 Papers) & Live External Fetchers:** Unites seeded multi-source scholarly works—`Chanakya Repository` (**140**), `OpenAlex` (**125**), `arXiv` (**124**), `Semantic Scholar` (**113**), and verified peer-reviewed faculty/curated DOI works (**12** across `DOI / Nature`, `DOI / Cell`, `DOI / Springer`, `DOI / mBio`, `DOI / Protein Science`, `DOI / Structure`, `DOI / arXiv`, `DOI / JMB`, `DOI / Taylor & Francis`, `Nature`, `Test`)—alongside live on-demand ingestion from **arXiv Atom**, **OpenAlex**, and **Crossref** APIs (`backend/pipelines/ingestion/scholarly_fetcher.py`) via `/api/v1/papers/import` and `/api/v1/papers/ingest-batch`. Raw upstream XML/JSON responses are archived automatically into `backend/data/lakehouse/bronze/`.
3. **Internal User Interactions & Transactional Outbox:** Captures authentication events across **59 seeded institutional/demo accounts**, multi-photo discussion uploads (`posts.py`, `8` curated discussions, `13` comments), `59` user follow graphs (`follows`), `322` library save mappings (`saves`), search telemetry (`search_history`: `8` logs), and `2,089` time-stamped 60-day DuckDB warehouse events (`1,087 paper_save`, `505 search`, `497 post_created`). Domain mutations emit audit entries (`audit_log`: `222` records) and transactional outbox events (`outbox_events`: `65` records) via `db.publish_outbox()`.

---

# ETL/ELT Pipeline

The platform executes a **hybrid ETL/ELT architecture**: lightweight **ETL** cleaning runs during external REST API ingestion (`OfficialNewsSyncService`, `scholarly_fetcher.py`, `/papers/import`) and Medallion Silver transformation (`clean_and_promote_to_silver()` in `backend/pipelines/silver/transform_silver.py`) prior to persisting `papers_silver.parquet`, while **ELT-style** analytical projection synchronizes entities into DuckDB (`WarehouseEngine.sync_from_repository()`) and serializes Gold Parquet tables via `COPY ... TO ... (FORMAT PARQUET)`.

![End-to-End Twelve-Stage ETL/ELT Pipeline and Fault Resilience](docs/diagrams/fig_07.png){ width=92% }

*Figure 7: End-to-End Twelve-Stage ETL/ELT Pipeline & Fault Resilience.*

### 3.1 Live Ingestion Workers (`official_sync_service.py` & `scholarly_fetcher.py`)

Launched inside a non-blocking daemon thread during FastAPI `@app.on_event("startup")` (`backend/app/main.py`), `OfficialNewsSyncService.sync_official_news()` executes a resilient incremental sync loop every `900` seconds (15 minutes), also invocable via `POST /api/v1/university/sync-official-news`. Complementarily, `scholarly_fetcher.py` powers real-time `POST /api/v1/papers/import` (DOI/arXiv lookup via Crossref & arXiv Atom XML) and admin-triggered `POST /api/v1/papers/ingest-batch` (`arXiv + OpenAlex -> Bronze -> Silver Parquet -> DuckDB Gold`):

- **Extraction & Bronze Archival:** Issues HTTP GET requests to WordPress REST (`per_page=25&_embed=1`), arXiv Atom (`export.arxiv.org/api/query`), OpenAlex Works REST (`api.openalex.org/works`), and Crossref (`api.crossref.org/works/{doi}`), archiving unmodified XML/JSON payloads inside `backend/data/lakehouse/bronze/`.
- **Resilience Guard:** If network calls fail or time out, the workers log errors cleanly and strictly avoid purging or corrupting previously synced institutional or scholarly records.
- **Media Caching:** Extracts embedded `wp:featuredmedia` URLs or inline `<img>` sources, sanitizes filenames (`re.sub(r'[^a-zA-Z0-9_\-\.]', '_', filename)`), and caches images locally into `public/official/news/` (≥ 500 bytes check).
- **Silver Promotion & Quality Scoring:** `clean_and_promote_to_silver()` normalizes whitespace, validates authors/years, merges duplicates via MinHash/LSH, evaluates completeness (`run_paper_quality_checks()` returning `0.0–1.0` scored across `title`, `abstract`, `authors`, and `year`), and materializes `papers_silver.parquet`.

### 3.2 Warehouse Mart Materialization & Sync Mechanics

Whenever a user records activity (`record_activity_event`) or an administrator runs batch ingestion (`/papers/ingest-batch`), cascading user deletion (`db.delete_user`), or Parquet regeneration (`POST /api/v1/admin/analytics/export-parquet`), `warehouse.refresh_mart(db)` refreshes `dim_department` (conformed `dept-*` keys), `dim_topic`, `dim_user`, and `dim_paper` directly from `OperationalDatabase` dictionaries and materializes all four Gold `.parquet` tables to disk.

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

Integrating external scholarly APIs inevitably introduces duplicate records across sources—for instance, `paper-dup-001a` from `arXiv` and `paper-dup-001b` from `OpenAlex`, plus cross-source preprint pairs lacking identical publisher DOIs (e.g., `" [Preprint]"` or `"(Working Version)"` title variants). Figure 8 illustrates the multi-stage entity resolution pipeline combining identifier normalization with active **MinHash + LSH** approximate matching.

![Multi-Stage Duplicate Detection and Entity Resolution Workflow](docs/diagrams/fig_08.png){ width=52% }

*Figure 8: Multi-Stage Duplicate Detection and Entity Resolution Workflow (MinHash + LSH active in `citation_rank.py`).*

**Implemented Dual-Stage Entity Resolution (`backend/ml/graph_analysis/citation_rank.py`):** `resolve_and_merge_duplicates()` executes automatically inside both Silver Parquet ETL (`transform_silver.py`) and unified search indexing (`HybridSearchEngine._ensure_index()`):

1. **Normalized DOI Union-Find:** Strips URL prefixes (`https://doi.org/`, `https://dx.doi.org/`) via `_normalize_doi()` and merges exact matches in Disjoint-Set Union structure.
2. **Shingling, MinHash Signature & LSH Banding [7], [8]:** `shingle_tokens(title, k=5)` strips bracketed preprint/working-version markers and builds word unigrams, bigrams, and 5-character shingles; `minhash_signature()` computes **64** deterministic 32-bit salted `BLAKE2b` hashes partitioned into **`b = 16` bands × `r = 4` rows**. Candidate pairs sharing any band bucket pass strict collision guards (preventing false merges across distinct non-arXiv DOIs or numbered series like `"Study 1"` vs. `"Study 2"`) before checking exact shingle Jaccard `sim_exact >= 0.80`:

$$\hat{J}(A, B) = \frac{1}{m} \sum_{i=1}^{m} \mathbb{I}\big(h_i(A) = h_i(B)\big), \qquad P(\text{candidate pair} \mid s) = 1 - (1 - s^r)^b$$

Evaluated on the 10-pair annotated entity-resolution benchmark (`run_evaluation.py`), MinHash + LSH elevates recall from **0.100** (`F1 = 0.1818`, Exact DOI only) to **1.000** (`Precision = 0.9091`, **`F1 = 0.9524`**), merging duplicate source tags cleanly (`"sources": ["OpenAlex", "arXiv"]`) without polluting search panels.

---

# Data Mining Techniques and Algorithms

Chanakya Research Commons organizes intelligent discovery, personalization, burst monitoring, and citation-grounded answering over curated operational and warehouse data using the architecture shown in Figure 9.

![Integrated Data Mining Pipeline and Feature Transformation Flow](docs/diagrams/fig_09.png){ width=92% }

*Figure 9: Integrated Data Mining Pipeline & Feature Transformation Flow.*

Table 8 summarizes every engineered feature transformation executed at runtime across the implemented Python mining modules.

| Mining Module | Engineered Feature | Mathematical Formulation | Range |
| :--- | :--- | :---------------------------------- | :---: |
| **`HybridSearchEngine`** | `title_kw`, `abs_kw`, `author_kw` (BM25-IDF) | `sum(idf(q) * tf*(k1+1)/(tf+k1)) / sum(idf(q))`, `k1=1.2` | `[0.0, 1.0]` |
| **`HybridSearchEngine`** | `semantic` (TF-IDF Cosine + Synonyms) | `(Q_exp · D_tfidf) / (||Q_exp|| · ||D_tfidf||)` | `[0.0, 1.0]` |
| **`citation_rank.py`** | `pagerank_score` & MinHash LSH | Power iteration `d=0.85` (25 iters); `64` BLAKE2b MinHashes (`16×4`) | `[0.0, 1.0]` |
| **`HybridSearchEngine`** | `citations` & `recency` | `min(citations / 500, 1.0)`, `clamp((year − 2018) / 8.0, 0, 1)` | `[0.0, 1.0]` |
| **`RecommenderEngine`** | `recommend_papers` (Content + Jaccard CF) | `2.5·|I_u ∩ D| + 6.0·sum(J(u,v)) + 0.8·I(dept) + citations/400 + 0.25·saves` | `≥ 0.0` |
| **`RecommenderEngine`** | `collab_affinity` & `also_saved` Lift | `2.5·|I_u∩I_v| + 1.5·|S_u∩S_v| + dept`, `P(A∩B)/(P(A)P(B))` | `≥ 0.0` |
| **`TrendAndSpamDetector`** | `growth_pct` & `z_score` (30d DuckDB) | `100 · (c − b) / max(1, b)`, `(c − b) / sqrt(max(10, b))` | `(-∞, +∞)` |

*Table 8: Feature Engineering Transformations Across Active Mining Engines.*

### 5.1 Lexical Retrieval (BM25-IDF), TF-IDF Semantic Cosine, and Hybrid Search Fusion

Classical **TF-IDF** weights query terms by corpus rarity ($\text{idf}(t) = \log((N+1)/(\text{df}(t)+1)) + 1$), while **Okapi BM25** [5] dampens repeated term saturation:

$$\text{BM25}(D, Q) = \sum_{i=1}^{|Q|} \text{IDF}(q_i) \cdot \frac{f(q_i, D) \cdot (k_1 + 1)}{f(q_i, D) + k_1 \cdot \left(1 - b + b \cdot \frac{|D|}{\text{avgdl}}\right)}$$

In PostgreSQL DDL (`20261122000000_init_schema.sql`), lexical scoring uses `ts_rank_cd()` over GIN-indexed English `tsvector` documents fused with dense 384-dimensional cosine distance (`1 - (embedding <=> query_embedding)`) indexed via HNSW [15]. In the live Python runtime (`HybridSearchEngine` inside `backend/ml/search/hybrid_search.py`), zero external GPU model servers are required: the engine caches corpus-wide IDF weights, **Citation PageRank** priors, and **MinHash/LSH** canonicalized papers on catalog load (`_ensure_index()`), blending BM25-style keyword coverage (`k1 = 1.2`) with domain-synonym-expanded (`SYNONYM_EXPANSIONS`: `"protein" -> ["crystal", "structural", "helicase", ...]`, `"xray"`, `"dna"`, `"drug"`, `"privacy"`, `"sanskrit"`, `"quantum"`) **TF-IDF Cosine Similarity** (`_compute_semantic_cosine`), illustrated in Figure 10.

![Four-Panel Hybrid Search Ranking and Cache Architecture](docs/diagrams/fig_10.png){ width=94% }

*Figure 10: Four-Panel Hybrid Search Ranking & Upstash Redis Cache Architecture (`HybridSearchEngine`; extended in v2 with MinHash/LSH dedup, Citation PageRank, and DOI-prefixed library predicates).*

Specifically, `HybridSearchEngine.search_unified()` aggregates signals by selected retrieval mode (`hybrid_search.py` lines 169–181):

- **Keyword Mode:** $S_{\text{kw\_mode}} = 0.50\, S_{\text{kw}}(Q, d_{\text{title}}) + 0.30\, S_{\text{kw}}(Q, d_{\text{abs}}) + 0.20\, S_{\text{kw}}(Q, d_{\text{auth}})$
- **Semantic Mode:** $S_{\text{sem\_mode}} = 0.70\, S_{\text{cos}}(Q_{\text{exp}}, d) + 0.20\, S_{\text{kw}}(Q, d_{\text{title}}) + 0.10\, PR(d)$
- **Hybrid Fusion Mode (Default):**

$$S_{\text{hybrid}}(Q, d) = 0.35\, S_{\text{kw}}(Q, d_{\text{title}}) + 0.20\, S_{\text{kw}}(Q, d_{\text{abs}}) + 0.25\, S_{\text{cos}}(Q_{\text{exp}}, d) + 0.12\, PR(d) + 0.04\,\tilde{C}(d) + 0.04\,\tilde{R}(d)$$

Candidates scoring > 0.03 partition across `external_papers` (`arXiv`, `OpenAlex`, `Semantic Scholar`, `Crossref`), `university_library` (explicitly matching `Chanakya Repository`, `Institutional Vault`, `Faculty Preprints`, `University Repository`, saved papers, AND verified `'DOI / ...'` faculty publications), `members` (`0.35·name + 0.25·dept + 0.30·interests + 0.10·bio`), and `posts` (`0.40·title + 0.30·content + 0.30·tags`), cached in Upstash Redis (`crc:search:v2:*`) for unauthenticated queries.

### 5.2 Content-Based, Collaborative Filtering, and Association Rule Recommendations

Implemented inside `RecommenderEngine` (`backend/ml/recommendations/recommender.py`) and depicted in Figure 11, three recommendation mechanisms serve `F6`:

![Multi-Strategy Recommendation and Co-Save Mining Architecture](docs/diagrams/fig_11.png){ width=88% }

*Figure 11: Multi-Strategy Recommendation & Co-Save Association Mining (`RecommenderEngine`).*

1. **Hybrid Content + User-User Jaccard Collaborative Filtering (`recommend_papers`):** Builds per-user save baskets $B_u$ from `db.saves` (`322` entries across `59` users), removes papers already saved by user $u$, computes peer Jaccard overlap $J(u, v) = |B_u \cap B_v| / |B_u \cup B_v|$ against peer baskets containing candidate $p$, and fuses collaborative evidence with profile/followed-topic interest matching, department boost, citation count, and save popularity:
   $$\text{Score}(u, p) = 2.5 \cdot |\{i \in I_u : i \subseteq \text{text}(p)\}| + 6.0 \sum_{v : p \in B_v} J(u, v) + 0.8\,\mathbb{I}(\text{dept}_u \subseteq \text{text}(p)) + \frac{\text{citations}_p}{400.0} + 0.25\,\text{saves}_p$$
   Zero-history accounts automatically receive explicit cold-start seminal recommendations (`cold_start_popularity_v1`), whereas active scholars receive `hybrid_cf_content_v2` / `collaborative_filtering_v2` explainability tags.
2. **Collaborator Matching (`recommend_collaborators`):** Evaluates interest overlap, shared library saves, and intra/cross-department bonuses across all `59` profiles (`2.5·|common| + 1.5·shared_saves + (1.0 if same_dept else 0.6 if common)`), enforcing an identity/name-equality guard so users are never recommended themselves.
3. **Association Rule Mining (`get_also_saved`):** Classical market-basket association rule mining [9], [10] computes genuine pairwise **Support**, **Confidence**, and **Lift** over all populated user save baskets $B_u$:

$$\text{Support}(X \Rightarrow Y) = \frac{|\{u : X, Y \in B_u\}|}{|U_{\text{baskets}}|}, \quad \text{Confidence}(X \Rightarrow Y) = \frac{|\{u : X, Y \in B_u\}|}{|\{u : X \in B_u\}|}, \quad \text{Lift}(X \Rightarrow Y) = \frac{\text{Confidence}(X \Rightarrow Y)}{P(Y)}$$

Rules sort descending by `(co_save_frequency, lift_score)` with graceful title-word similarity fallback on unseen cold papers, powering the live `"Members Who Saved This Also Saved"` section inside `PaperDetailsPage.tsx`.

### 5.3 Clustering and Topic Modeling *(Architectural Design)*

Unsupervised clustering organizes uncategorized research abstracts into institutional subject taxonomies (`F9`). While `scikit-learn >= 1.5.0` is provisioned in `backend/requirements.txt`, automated **K-Means** [11] and **Agglomerative Hierarchical Clustering** remain architectural extensions not wired to runtime REST endpoints (`[VERIFICATION REQUIRED — ARCHITECTURAL DESIGN ONLY]`):

- **K-Means Optimization** minimizes intra-cluster squared Euclidean distance across *K* clusters over $L_2$-normalized TF-IDF or SBERT vectors:
  $$J = \sum_{k=1}^{K} \sum_{x_i \in S_k} \|x_i - \mu_k\|_2^2$$
- **Agglomerative Hierarchical Clustering** builds nested bottom-up merge dendrograms matching Chanakya University's natural `topic -> department -> school` hierarchy, validated via the mean **Silhouette Coefficient** [12], $s(i) = (b(i) - a(i)) / \max(a(i), b(i))$.

### 5.4 Citation Network Analysis and Implemented PageRank

**Active Citation & Topic-Hub PageRank (`compute_citation_pagerank` in `backend/ml/graph_analysis/citation_rank.py`):** Rather than remaining unimplemented, directed power-iteration **PageRank** [18] executes dynamically during catalog indexing (`_ensure_index()`):

$$PR(v) = (1 - d)\, t(v) + d \left(\sum_{u \in B_v} \frac{PR(u)}{L(u)} + M_{\text{dangling}} \cdot t(v)\right), \qquad d = 0.85, \; 25\text{ iterations}$$

The graph combines explicit `references` edges (where present) with topic-citation authority links pointing to top-cited anchor papers per keyword hub, using a normalized `citation_count` personalized teleport vector $t(v)$ and normalizing final ranks cleanly to $[0.0, 1.0]$ for Hybrid Search fusion. Complementarily, DuckDB executes **weighted cross-department collaboration graph joins** (`get_cross_department_collaboration_matrix()`), extracting 10 symmetric cross-department co-interaction edges across the `2,089` warehouse events.

### 5.5 Live Sliding-Window Trend Velocity and Moderation Anomaly Detection

Implemented inside `TrendAndSpamDetector` (`backend/ml/anomaly_detection/trend_detector.py`) and depicted in Figure 12, subsystem `F7` tracks live temporal topic bursts and actor abuse:

![Topic Velocity Z-Score Spike and Collaboration Topology](docs/diagrams/fig_12.png){ width=54% }

*Figure 12: Topic Velocity Z-Score Spike Pipeline (`TrendAndSpamDetector`) & Co-Occurrence Graph Topology.*

1. **Live DuckDB Sliding-Window Velocity & Z-Score Spikes:** Calling `warehouse.get_sliding_window_topic_trends(window_days)` compares current-window counts $c$ (`event_timestamp >= NOW() - INTERVAL '{d} DAY'`) against preceding-window baseline $b$ (`-{2d}` to `-{d}` days), enriched with active operational discussion tags (`+3`) and recent search queries (`+2`):
   $$\text{Growth Rate (\%)} = \left(\frac{c - b}{\max(1, b)}\right) \times 100, \qquad Z = \frac{c - b}{\sqrt{\max(10, b)}}$$
   Topics satisfying **both** `z_score >= 2.0` AND `growth_percentage >= 100.0` raise `is_spike = True` (`ACCELERATING`); topics with `growth >= 20%` mark `RISING`; remaining topics mark `STEADY`.
2. **Real-Time Moderation & Anomaly Watchdog (`get_moderation_flags`):** Dynamically scans three live threat/anomaly vectors merged with persisted admin flags: (a) **`DUPLICATE_PAPER_CLUSTER`** surfaced directly from `resolve_and_merge_duplicates()` (`flag-auto-dup-clusters`); (b) **`SPAM_BURST`** flagging predatory/promotional keywords (`"predatory"`, `"buy citations"`, `"essay mill"`, `"crypto airdrop"`, `"guaranteed publication"`, etc.) or ≥6 high-burst posts per author; and (c) **`ANOMALOUS_SEARCH_VOLUME`** detecting automated query bursts (≥25 identical queries in the rolling 100-search window). Admin review persists decisions (`APPROVE`, `DISMISS`, `BAN_USER`) via `POST /trends/admin/flags/{id}/review`. Scaling toward multivariate **Isolation Forest** [13] anomaly detection remains an architectural extension.

### 5.6 Citation-Grounded RAG Research Assistant

`ResearchAssistantRAG` (`backend/rag/research_assistant.py`) grounds plain-language inquiries against verified abstracts in `OperationalDatabase`, illustrated in Figure 13.

![Citation-Grounded RAG Pipeline](docs/diagrams/fig_13.png){ width=92% }

*Figure 13: Citation-Grounded Retrieval-Augmented Generation Pipeline (`ResearchAssistantRAG`, augmented in v2 with Google Gemini API synthesis and deterministic fallback).*

Query tokens (`len(w) > 3`) rank matching candidate abstracts, extract top-3 works, slice exact two-sentence snippets labeled `Abstract & Methodology` with confidence scores (`0.87`, `0.82`, `0.77`), construct numbered `[1]`–`[3]` citations carrying paper DOIs, synthesize answers via **Google Gemini API** (`gemini-3.6-flash` / fallback chain over `/v1beta/interactions` and `:generateContent` when `GEMINI_API_KEY` is configured) or seamlessly fall back to grounded template synthesis (`Chanakya-RAG-Grounded-v1.2`) if unreachable/offline, and persist dialogue state in `db.assistant_conversations`. Table 9 summarizes verified algorithm status across the entire mining tier.

| Algorithm / Technique | Codebase Location | Status | Time Complexity |
| :--- | :--- | :--- | :--- |
| **Hybrid Search v2 (BM25-IDF + TF-IDF Cosine + PageRank)** | `hybrid_search.py` | **Implemented & Active** | `O(N · (|Q| + L_bar))` |
| **MinHash (64 hashes) + LSH (16×4) Entity Resolution** | `citation_rank.py` | **Implemented & Active** | `O(N · m · S_bar + b · N)` |
| **Citation Graph Power-Iteration PageRank (`d=0.85`)** | `citation_rank.py` | **Implemented & Active** | `O(I · (|V| + |E|))` |
| **Dense Vector ANN Search (`pgvector` HNSW)** | `20261122000000_init_schema.sql` | **SQL DDL Only** (`emb=0`) | `O(log N)` ANN lookup |
| **Hybrid Content + User-User Jaccard CF + Cold-Start** | `recommender.py` | **Implemented & Active** | `O(|U|·|B_bar| + N)` |
| **Co-Save Association Rules (Support / Confidence / Lift)** | `recommender.py` (`get_also_saved`) | **Implemented & Active** | `O(|S|)` |
| **K-Means / Hierarchical / Isolation Forest Batch** | `scikit-learn` Spec | **Proposed Design** | Dataset-dependent |
| **Department Co-Occurrence Matrix & 3-Level Drill-Down** | `warehouse_engine.py` | **Implemented & Active** | Columnar self-join / scan |
| **Live DuckDB Sliding-Window Z-Score & Spam Watchdog** | `trend_detector.py` | **Implemented & Active** | `O(N_events + |P|)` |
| **Google Gemini + Extractive Grounded RAG Synthesis** | `research_assistant.py` | **Implemented & Active** | `O(N · |Q|)` + LLM call |

*Table 9: Algorithm Implementation Status, Computational Complexity, and Verification Matrix.*

---

# Implementation

The implemented repository balances zero-cost local reproducibility (`operational_store.json` + `warehouse.duckdb`) with drop-in cloud adapters configured via `.env` environment settings (`backend/app/config.py`).

### 6.1 Backend Services, Security, Authentication, and Caching Implementation

`backend/app/main.py` instantiates FastAPI `1.0.0`, mounts CORS middleware for Vite clients (`localhost:3000`, `localhost:5173`) and Vercel edge origins, attaches HTTP correlation/latency headers (`X-Request-ID`, `X-Process-Time-Ms`), registers structured exception contracts (`ChanakyaException`), mounts static fallback media storage (`/storage/local/`), spawns the 900-second `OfficialNewsSyncService` daemon thread on startup (skipped gracefully inside serverless Vercel runtimes via `api/index.py`), and wires all **13 modular API v1 routers** under `/api/v1/*`: `/auth`, `/users`, `/admin/users`, `/papers`, `/library`, `/posts`, `/search`, `/recommendations`, `/trends`, `/assistant`, `/admin/analytics`, `/university`, and `/storage`.

Security in `app/core/security.py` and `app/core/permissions.py` employs salted PBKDF2-HMAC-SHA256 (`100,000` rounds) with constant-time verification (`hmac.compare_digest`), `HS256` JWT tokens (`ACCESS_TOKEN_EXPIRE_MINUTES = 120`, `REFRESH_TOKEN_EXPIRE_DAYS = 7`), and **strict fail-closed Bearer validation** (`get_current_user()` raises HTTP 401 on missing/invalid headers). Supabase Mail OTP / Magic Link authentication (`email_otp_service.py`, `/auth/otp/*`, `/auth/supabase/exchange`) complements password sign-in across **59 pre-built accounts** (`7` primary `@chanakyauniversity.edu.in` personas, `6` quick demo logins, and `46` seeded cohort scholars), while `require_role(["admin"])` protects institutional analytics, user role/status/deletion/password-reset controls, batch ingestion, and news CMS endpoints.

### 6.2 Multi-Image Storage & Real-Time Institutional Portals

In `backend/app/infrastructure/storage/r2_storage.py`, `CloudflareR2Storage.upload_image()` enforces binary Pillow decoding (`Image.open().verify()`), extracts width/height metadata, writes full-resolution objects to Cloudflare R2 (via Boto3) or `/storage/local/`, and generates optimized ≤ 400 × 400 JPEG/PNG/WebP thumbnails. PDF manuscript uploads (`POST /api/v1/papers/{id}/upload-pdf`) and lakehouse R2 replication (`POST /api/v1/storage/sync-lakehouse`) share the same S3 adapter. Deleting a discussion post (`DELETE /api/v1/posts/{post_id}`) automatically invokes `r2_storage.delete_file()` on both original and thumbnail assets. Meanwhile, `/api/v1/university/*` exposes institutional directories, verified faculty search, carousel slide CRUD, scrolling ticker updates, and admin news publishing endpoints.

### 6.3 Frontend Application & Live Full-Stack Integration

Built with React 18.3.1, TypeScript 5.7.2, Vite 6.4.6, Tailwind CSS 3.4.17, and Recharts 2.15.0, the web client (`src/app/routes.tsx`) delivers responsive Light/Dark workspaces across Student, Faculty, Researcher, and Administrator personas, deployed live on **Vercel**. State management (`src/stores/useAppStore.ts`) hydrates up to `600` canonical papers (`/api/v1/papers?limit=600`), followed topics (`FOLLOWED_TOPICS`), and live university announcements from FastAPI on startup. Every primary subsystem view connects directly to FastAPI REST services via `src/services/api.ts`:

- **Single Sign-On & OTP Flow (`AuthPage.tsx`, `AuthUtilityPages.tsx`, `SupabaseCallbackPage.tsx`):** Unified login without manual role selection automatically routes scholars to `/student/dashboard`, `/faculty/dashboard`, `/researcher/dashboard`, or `/admin/dashboard`, supporting Password Sign In, Supabase Mail OTP + redirect-link recovery, and Forgot/Reset Password flows.
- **Discovery, Library & Community (`UnifiedSearchPage.tsx`, `PaperDetailsPage.tsx`, `LibraryActionPages.tsx`, `CommunityPage.tsx`):** `ImportPaperPage` executes live arXiv/Crossref `api.importPaper()` metadata ingestion; `PaperDetailsPage` fetches live `"Members Who Saved This Also Saved"` association rules (`api.getAlsoSavedPapers()`) and persists paper notes (`PATCH /library/papers/{id}/notes`); `CommunityPage` fetches backend-ranked `personalized`, `following`, and `popular` feeds (`api.getPosts()`).
- **Recommendations, Trends & Admin BI (`RecommendationsPage.tsx`, `TrendsPage.tsx`, `AdminDashboard.tsx`, `AdminManagementPages.tsx`):** `RecommendationsPage` queries live CF paper (`/recommendations/papers`) and collaborator (`/recommendations/members`) endpoints; `TrendsPage` renders live DuckDB sliding-window Z-scores, topic follow/unfollow toggles (`api.followTopic()`/`api.unfollowTopic()`), and school momentum inferred across disciplines; and `AdminDashboard` + `/admin/*` pages wire live DuckDB charts, moderation queues (`api.getAdminModerationFlags()`), RFC 4180 CSV report downloads, R2 lakehouse sync, and the **Sync Scholarly Batch (F4)** trigger formatting `completeness_score * 100%`.

---

# Results and Discussion

All quantitative measurements documented below were executed directly against the persisted project workspace on **2026-11-27** inside `backend/.venv` (Python 3.14.6, DuckDB 1.x, PyArrow, Vitest 4.1.12, Pytest 9.2.0) via `backend/scripts/run_evaluation.py` and direct warehouse timing harnesses. Zero unexecuted metrics or theoretical estimates are substituted for measured numbers; unimplemented batch extensions are explicitly distinguished.

### 7.1 Verified Dataset Inventory & Completeness Audit

Direct programmatic inspection of `backend/data/operational_store.json` (`1,187,084` bytes), `backend/data/warehouse.duckdb` (`5,517,312` bytes), and `backend/data/lakehouse/` confirms record volumes against problem-statement targets in Table 10 and metadata completeness in Table 11.

| Dataset Entity | Target | Operational JSON Store | DuckDB Warehouse / Lakehouse | Engineering Explanation |
| :--- | :---: | :---: | :---: | :---------------------------------------- |
| **Scholarly Papers** | ≥ 500 | **514** | **514** (`dim_paper` / `silver`) | **Exceeded:** 140 Chanakya Repo, 125 OpenAlex, 124 arXiv, 113 Semantic Scholar, 12 DOI/Peer-Reviewed works (`513` canonical after MinHash dedup). |
| **University Members** | ≥ 50 | **59 Users / 59 Profiles** | **59** (`dim_user`) | **Exceeded:** 59 pre-built institutional & demo login profiles stored; 20 public `faculty_profiles` remain separate per privacy policy. |
| **Schools / Departments** | ≥ 6 | **6 Schools / 21 Depts** | **6** (`dim_department`) | **Exceeded:** Covers all 6 authentic Chanakya University constituent schools, 26 programmes, and conformed `dept-*` join keys. |
| **Library Saves & Follow Graph** | Active | **322 Saves / 59 Follows** | Merged into `fact_research_activity` | Populated via `seed_lakehouse_and_interactions.py` enabling live Collaborative Filtering and Association Rules. |
| **Posts & Comments** | Curated | **8 Posts / 13 Comments** | — | Clean multi-department faculty/researcher discussions feeding personalized/following feeds and tag signals. |
| **Activity Events** | Logged | `8` searches / `222` audit logs | **2,089** (`fact_research_activity`) | **Curated 60-Day OLAP Mart:** `1,087 paper_save`, `505 search`, `497 post_created` (+ `10,000`-row cold-start fallback on Vercel). |
| **Medallion Lakehouse Files** | 3 Tiers | `65` outbox events | **8 Bronze / 1 Silver / 4 Gold** | Active disk Parquet/raw artifacts (`papers_silver.parquet` 23.1 KB; Gold Parquet tables 44.5 KB total). |
| **Institutional News** | Official Feed | **30 Live Articles** + 6 Ticker | — | Continuously updated from `chanakyauniversity.edu.in` WP REST API. |

*Table 10: Verified Repository Dataset Inventory vs. Problem Statement Targets.*

| Field Audited (`papers`) | Non-Null Count | Completeness | Quality Audit Observation |
| :--- | :---: | :---: | :---------------------------------------- |
| `title` | 514 / 514 | **100.0%** | Valid normalized strings across all records; zero null titles. |
| `abstract` | 514 / 514 | **100.0%** | Full abstract text present across every paper (`1995`–`2026`). |
| `authors` | 514 / 514 | **100.0%** | Non-empty author arrays verified; `run_paper_quality_checks()` scores **1.000 (100%)**. |
| `doi` | 514 / 514 | **100.0%** | Canonicalized with MinHash+LSH merging planted duplicate cluster (`paper-dup-001a` & `paper-dup-001b`). |
| `embedding` (`vector(384)`) | 0 / 514 | **0.0%** | Dense neural vectors unpopulated in JSON; Python runtime uses corpus-wide TF-IDF cosine instead. |

*Table 11: Data Quality Completeness & Duplicate Audit on 514 Canonical Papers.*

### 7.2 Analytical Data Warehouse Performance (`warehouse.duckdb` & Parquet)

Executing five-run benchmarks directly over `warehouse.duckdb` (`2,089` curated `fact_research_activity` rows) and `fact_research_activity.parquet` (`23,841` bytes) confirms **sub-2 millisecond** OLAP latency across every aggregation—including the conformed `StarJoin` across all 5 active departments—summarized in Table 12 and plotted in Figure 14.

| Analytical Query Benchmark | Rows | Min Latency | Mean (5 Runs) | Top Observed Result |
| :--- | :---: | :---: | :---: | :---------------------------------------- |
| **`DeptRankings`** (`LEFT JOIN dim_department`) | 5 | 0.87 ms | **1.29 ms** | `dept-cse`: 898 events; `dept-bio`: 379 events |
| **`TopTopics`** (`GROUP BY topic_name LIMIT 10`) | 9 | 0.33 ms | **0.40 ms** | `Retrieval-Augmented Generation`: 402 events (59 researchers) |
| **`CollabMatrix`** (Symmetric `a1.paper_id = a2.paper_id`) | 10 pairs | 1.06 ms | **1.21 ms** | `dept-bio` ↔ `dept-cse`: 1,142 shared interactions |
| **`ParquetScan`** (`read_parquet('fact_research_activity.parquet')`) | 3 types | 0.41 ms | **0.54 ms** | `paper_save`: 1,087; `search`: 505; `post_created`: 497 |
| **`StarJoin`** (`fact_research_activity` JOIN `dim_department`) | **5 depts** | 0.63 ms | **0.69 ms** | **Resolved:** All 5 `dept-*` keys match `dim_department` (`dept-cse` -> *Computer Science & Engineering*, `898` events) |
| **`OLAPDrillDown`** (`L2 Topics` & `L3 Members`) | 9 / 20 | — | **2.86 ms** | `dept-cse`: 9 Level-2 topics; `RAG`: 20 Level-3 members (`run_evaluation.py`) |
| **`CSVExport`** (`export_analytics_csv()`) | 432 B | — | **2.22 ms** | RFC 4180 CSV administrative report exported on demand |

*Table 12: Measured DuckDB Analytical Warehouse Query Latencies (5-Run Benchmark & OLAP Drill-Down).*

![Measured DuckDB OLAP Latencies and Department Activity Volume](docs/diagrams/fig_14.png){ width=96% }

*Figure 14: Measured DuckDB OLAP Latencies (5-Run Mean/Min) & Department Research Engagement Volume.*

**Key Warehouse Finding:** Harmonizing `dim_department.department_id` to conformed `dept-*` keys resolved the prior zero-row inner join defect completely (`StarJoin` returns all 5 active departments in **0.69 ms** mean). Simultaneously, Snappy Parquet compresses all 514 `dim_paper` bibliographic records into `16,663` bytes and `2,089` fact events into `23,841` bytes (`11.4` bytes/event), enabling direct zero-copy scanning in **0.54 ms**.

### 7.3 Information Retrieval, Deduplication & Recommender Evaluation (`run_evaluation.py`)

Evaluating the v2 mining pipelines cleanly against annotated ground-truth benchmarks (`backend/data/ground_truth/evaluation_benchmark.json`) establishes reproducible quantitative gains over baseline methods across three core `F5`/`F6` tasks:

$$P@K = \frac{|\text{Ret}_{1..K} \cap R_{\text{gt}}|}{K}, \quad \text{MRR} = \frac{1}{|Q|} \sum_{i=1}^{|Q|} \frac{1}{\text{rank}_i}, \quad \text{nDCG}@K = \frac{\sum_{i=1}^{K} \frac{\text{rel}_i}{\log_2(i+1)}}{\text{IDCG}@K}$$

Table 13 and Figure 15 (left subplot) present the verified results executed via `backend/scripts/run_evaluation.py`.

| Subsystem & Benchmark Task | Method Compared | Primary Quantitative Metrics | Mean Latency / Throughput |
| :--- | :--- | :--- | :---: |
| **F5: Search (`10` Ground-Truth Queries)** | Keyword Baseline | `P@5 = 0.260` · `P@10 = 0.170` · `MRR = 0.809` · `nDCG@10 = 0.508` | `147.7 ms` |
| **F5: Search (`10` Ground-Truth Queries)** | **Hybrid Search v2** (`BM25 + TF-IDF Cosine + PageRank`) | **`P@5 = 0.420` · `P@10 = 0.350` · `MRR = 0.917` · `nDCG@10 = 0.718`** | **`11.0 ms` (13.4× faster)** |
| **F5: Entity Resolution (`10` True Pairs + Distractors)** | Exact DOI Only Baseline | `P = 1.000` · `R = 0.100` · `F1 = 0.182` (`TP=1, FN=9`) | Instantaneous |
| **F5: Entity Resolution (`10` True Pairs + Distractors)** | **MinHash (64) + LSH (16×4) + Shingle Jaccard** | **`P = 0.909` · `R = 1.000` · `F1 = 0.952` (`TP=10, FP=1, FN=0`)** | Cached on index load |
| **F6: Paper Recommendations (`10` User Holdouts)** | Global Popularity Baseline | `P@5 = 0.020` · `R@5 = 0.050` · `nDCG@5 = 0.031` | `—` |
| **F6: Paper Recommendations (`10` User Holdouts)** | **Hybrid Content + User-User Jaccard CF** | **`P@5 = 0.160` · `R@5 = 0.400` · `nDCG@5 = 0.277`** | **`1.02 ms`** (`usr-student-001`) |
| **F6: Co-Save Association Rules (`db.saves`)** | **Support / Confidence / Lift (`get_also_saved`)** | **`50` Rules · Mean Lift = `2.239` · Mean Confidence = `0.515`** | **`0.07 ms`** (`paper-001`, Lift `11.8`) |

*Table 13: Quantitative IR Search, MinHash Deduplication & Collaborative Filtering Benchmark Results (`run_evaluation.py`).*

![Information Retrieval Benchmark and Topic Z-Score Velocity](docs/diagrams/fig_15.png){ width=96% }

*Figure 15: Information Retrieval Benchmark (Keyword vs. Hybrid Search v2) & Live DuckDB Sliding-Window Trend Z-Scores.*

**Diagnostic Discussion:** Integrating IDF-weighted BM25 coverage, synonym-expanded TF-IDF cosine vectors, and citation PageRank priors (`HybridSearchEngine`) improved `nDCG@10` from **0.5075 to 0.7179 (+41.5% relative)** and doubled `Precision@10` (**0.170 → 0.350**) while reducing mean query latency by **13.4×** (`147.7 ms → 11.0 ms`) through cached index structures. Expanding library filters to include `'DOI / ...'` strings restored visibility for Chanakya faculty journal publications in `university_library`. Similarly, seeding department-aligned saves unlocked genuine User-User Collaborative Filtering (`8.0×` `Precision@5` and `9.0×` `nDCG@5` over popularity) and informative Market-Basket Lift (**2.239** average across 50 rules). Note candidly that dense `384`-dim `pgvector` neural embeddings remain unpopulated in JSON (`0/514`), leaving cross-lingual/deep paraphrase semantic retrieval as future work.

### 7.4 Trend Velocity, Spam Anomaly Detection & RAG Evaluation

- **Recommender Execution (`usr-student-001`):** `recommend_papers(limit=10)` executed in **1.02 ms** (`collaborative_filtering_v2`, top score `22.334`); `recommend_collaborators(limit=5)` executed in **0.13 ms** (top affinity `7.6`, self-name excluded); `get_also_saved('paper-001')` executed in **0.07 ms** returning 5 co-save rules (top co-save frequency `5`, Lift `11.8`).
- **Live Sliding-Window Trend Burst Evaluation (`TrendAndSpamDetector`):** Executed in **25.49 ms** over DuckDB's 30-day sliding windows merged with discussion tags and searches (Table 14, Figure 15 right subplot). Against the annotated spike benchmark (`Retrieval-Augmented Generation` and `Vedic Epistemology & NLP`), the detector achieved **`Recall = 1.000`**, **`Precision = 0.667`**, and **`F1 = 0.800`** (with emerging `CRISPR-Cas9 Therapeutics` also crossing `Z >= 2.0`).
- **Moderation Spam & Duplicate Cluster Evaluation:** On the annotated spam/benign actor benchmark (`run_evaluation.py`), `get_moderation_flags()` achieved **`Precision = 1.000`, `Recall = 1.000`, `F1 = 1.000`** (`TP = 4, FP = 0, FN = 0`), while automatically flagging the live MinHash duplicate cluster (`flag-auto-dup-clusters`).
- **Grounded RAG (`ResearchAssistantRAG`):** Configured with Google Gemini (`gemini-3.6-flash` primary with multi-model chain) and deterministic local fallback (`Chanakya-RAG-Grounded-v1.2`); when external Gemini API quota/network is unavailable during local execution, automatic fallback answers `"What are the key methodologies in molecular property prediction?"` with `3` verified DOI citations and `3` sliced abstract passages.

| Research Topic (`30`-Day Window) | Current (c) | Baseline (b) | Growth Rate | Z-Score | Classification Status |
| :--- | :---: | :---: | :---: | :---: | :--------------------- |
| **Retrieval-Augmented Generation** | 310 | 97 | **+219.6%** | **+21.63** | `ACCELERATING` (`is_spike = True`) |
| **Vedic Epistemology & NLP** | 264 | 95 | **+177.9%** | **+17.34** | `ACCELERATING` (`is_spike = True`) |
| **CRISPR-Cas9 Therapeutics** | 223 | 97 | **+129.9%** | **+12.79** | `ACCELERATING` (`is_spike = True`) |
| **Graph Neural Networks** | 157 | 95 | **+65.3%** | **+6.36** | `RISING` (`is_spike = False`) |
| **Post-Quantum Cryptography** | 113 | 95 | +18.9% | +1.85 | `STEADY` (`is_spike = False`) |
| **Crystal structure of a DExH box DNA heli** | 4 | 0 | +400.0% | +1.26 | `RISING` (`Z < 2.0`) |
| **Quantum Machine Learning** | 107 | 95 | +12.6% | +1.23 | `STEADY` (`is_spike = False`) |
| **Public Health Governance** | 106 | 95 | +11.6% | +1.13 | `STEADY` (`is_spike = False`) |
| **Sustainable Urban Modeling** | 85 | 95 | -10.5% | -1.03 | `STEADY` (`is_spike = False`) |

*Table 14: Measured Live DuckDB Sliding-Window Topic Velocity, Growth Percentage & Z-Score Outputs (`TrendAndSpamDetector`).*

### 7.5 Architectural Resolution & Remaining Audit Matrix

Table 15 documents the current verification status of every major engineering finding audited earlier in the project.

| Subsystem / Finding | Prior Audit Status | Current Verified System Status | Notes / Future Enhancement |
| :--- | :---: | :--- | :--- |
| **Warehouse Star Join (`dim_department`)** | HIGH Gap (`0` rows) | **RESOLVED (Active)** | Conformed `dept-*` IDs return **5 matched departments** (`0.69 ms`). |
| **Search Panel DOI Filter (`hybrid_search.py`)** | HIGH Gap (skipped) | **RESOLVED (Active)** | `'DOI / ...'` faculty papers surface cleanly in `university_library`. |
| **Auth Enforcement (`permissions.py`)** | HIGH (Dev fallback) | **RESOLVED (Active)** | `get_current_user()` enforces strict fail-closed HTTP 401 Bearer JWT check. |
| **Medallion Bronze/Silver Persistence** | MEDIUM Gap (Empty) | **RESOLVED (Active)** | **8 Bronze** XML/JSON captures + **Silver Parquet** (`23,120 B`) + **4 Gold Parquet** tables on disk. |
| **MinHash/LSH, PageRank, CF & Live Trends** | Design / Static | **RESOLVED (Active)** | MinHash `F1=0.952`, PageRank `d=0.85`, Jaccard CF `nDCG@5=0.277`, live DuckDB sliding-window trends. |
| **Frontend Live API Wiring & Single SSO** | Partial Mock Bindings | **RESOLVED (Active)** | `AuthPage` SSO + OTP, `ImportPaper`, `PaperDetails` also-saved/notes, `Trends`, `Community`, `AdminDashboard` Batch Sync wired to API. |
| **`pgvector` 384-d Neural Embeddings** | Unpopulated (`0/514`) | **Open Scope (SQL DDL Ready)** | Operational JSON leaves `embedding=0`; schedule `all-MiniLM-L6-v2` worker for dense HNSW vector search. |
| **Clustering, Isolation Forest & Secondary Facts** | Proposed Design | **Open Scope (`0` rows)** | `fact_paper_saves` & `fact_search_events` remain DDL-only; K-Means/Isolation Forest/SCD Type 2 planned next. |

*Table 15: Architectural Resolution & Implementation Status Audit Matrix.*

---

# Testing and Validation

Verification combines end-to-end REST integration testing via FastAPI `TestClient`, frontend UI/store testing via Vitest and React Testing Library in `jsdom`, and TypeScript production bundling (`vite build`). All test suites were executed after the final repository edits.

| Test Suite | Scope & Covered Checks | Execution Command | Verified Result |
| :--- | :-------------------------------------- | :------------------- | :---: |
| **Backend Integration (`test_backend.py`)** | Core endpoints (`BE-01`–`BE-15`: 4-role auth, library/posts, search/recs/trends/RAG/DuckDB, media cleanup, official university, admin RBAC/CMS), plus R2 storage (`BE-16`), paper PDF + lakehouse sync (`BE-17`), Vercel ASGI entrypoint (`BE-18`), Mail OTP login/register/reset (`BE-19`), Gemini RAG integration (`BE-20`), Star Join & 3-level OLAP drill-down (`BE-21`), library notes, topic follows & personalized feeds (`BE-22`), MinHash dedup & association rules (`BE-23`), and Silver Parquet lakehouse integrity (`BE-24`). | `cd backend && PYTHONPATH=. .venv/bin/pytest tests/test_backend.py -v` | **24 / 24 PASSED** (`64.42s`) |
| **Frontend Store (`store.test.ts`)** | Unauthenticated boot, session login/logout, paper save toggling, discussion creation/upvoting, collection CRUD, assistant citations, and Supabase redirect/OTP link recovery parser. | `npx vitest run` | **7 / 7 PASSED** (`25ms`) |
| **Frontend UI (`components.test.tsx`)** | `RoleBadge` rendering, `PaperCard` badges & citations, `PostCard` & skeletons, `PostImageGallery` 1–5+ image grid & lightbox, `ProfilePhotoEditModal`, `UniversityNewsSection`, `ChanakyaSocialFollow` 6 official URLs. | `npx vitest run` | **10 / 10 PASSED** (`91ms`) |
| **Production Build (`vite build`)** | Full strict TypeScript compilation (`tsc`) and production asset bundling across 2,045 modules (`983ms` total Vitest run). | `npm run build` | **0 ERRORS** (`2.73s`) |

*Table 16: Backend Pytest (24/24) & Frontend Vitest (17/17) Validation Summary.*

---

# Conclusion

**Chanakya Research Commons** delivers a unified full-stack Data Warehousing and Data Mining platform tailored specifically to the academic ecosystem of Chanakya University, Bengaluru, and deployed live on Vercel (`https://chanakya-research-commons-dmw-proje.vercel.app`). By cleanly isolating operational ACID storage (`OperationalDatabase` + 19-table Supabase PostgreSQL/`pgvector` schema) from vectorized columnar OLAP processing in **DuckDB** (`warehouse.duckdb`) and **Apache Parquet** Bronze/Silver/Gold lakehouse tiers, the system executes conformed 5-department Star Schema joins, 3-level OLAP drill-downs (`2.86 ms`), topic velocity aggregations (`0.40 ms`), and 10-pair symmetric cross-department collaboration matrices (`1.21 ms`) consistently in **under 3 milliseconds**.

Across all nine required subsystems (`F1`–`F9`), authentic university governance data (6 constituent schools, 21 departments, 26 programmes, 8 centres, 20 verified faculty profiles, live WordPress REST sync with `chanakyauniversity.edu.in`, and live arXiv/OpenAlex/Crossref ingestion) integrates seamlessly alongside a 514-paper scholarly repository and 59 pre-built accounts authenticated through a single role-routing SSO + Supabase OTP portal. Empirical evaluation (`run_evaluation.py`) establishes **Hybrid Search v2** effectiveness (`nDCG@10 = 0.718`, `MRR = 0.917` in `11.0 ms` vs. `147.7 ms` keyword baseline), **MinHash + LSH** entity resolution (`F1 = 0.952` vs. `0.182` exact DOI), **Collaborative Filtering** recommendations (`nDCG@5 = 0.277`, Lift `2.239` across 50 rules), and **Trend/Spam Detection** (`F1 = 0.800` spikes / `F1 = 1.000` spam), backed by **24/24 passing backend integration tests** and **17/17 passing frontend unit tests**.

---

# Future Enhancements

1. **Dense Neural Vector Activation (`pgvector` HNSW):** Schedule an offline `sentence-transformers/all-MiniLM-L6-v2` worker to populate `papers.embedding vector(384)` inside PostgreSQL HNSW indexes (`0/514` currently populated in JSON) so paraphrase and cross-vocabulary retrieval complement BM25 and TF-IDF cosine scoring.
2. **Unsupervised Clustering & Multivariate Anomaly Workers:** Activate scheduled `scikit-learn` workers for K-Means / Agglomerative topic taxonomy discovery (validated via Silhouette score) and multivariate **Isolation Forest** anomaly detection over search/post bursts.
3. **Dedicated Event Fact Tables & SCD Type 2 History:** Populate `fact_paper_saves` and `fact_search_events` alongside `fact_research_activity`, persist full multi-item **FP-Growth** frequent itemsets (`mlxtend`), and extend `dim_user` to **SCD Type 2** (`effective_from`, `effective_to`, `is_current`) for multi-year student-to-fellow cohort tracking.
4. **Streaming Event Bus Integration:** Promote the 65 transactional `outbox_events` into an asynchronous worker queue (e.g., Kafka or Supabase Webhooks) so external DOI harvests and `warehouse.refresh_mart()` projections execute decoupled from API request threads.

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
- **Analytical Star Schema (`backend/warehouse/duckdb/warehouse_engine.py`):** Provisions `dim_department` (6 conformed `dept-*` rows), `dim_user` (59 rows), `dim_paper` (514 rows), `dim_topic` (8 rows), `fact_research_activity` (`2,089` local rows; `10,000`-row cold-start fallback), `fact_paper_saves` (0 rows DDL), and `fact_search_events` (0 rows DDL), exported across `bronze/` (8 raw files), `silver/papers_silver.parquet` (`23,120 B`), and `gold/*.parquet` (4 Snappy Parquet tables).

## Appendix B: Data Mining Module Code Excerpt (`hybrid_search.py` & `citation_rank.py`)

```python
# Verbatim excerpt from backend/ml/search/hybrid_search.py (lines 161-191)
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
```

## Appendix C: Complete REST API Endpoints Matrix (`/api/v1`)

| Prefix | Verified Routes | Subsystem |
| :--- | :-------------------------------------------- | :---: |
| `/auth` | `GET /otp/status`, `POST /login`, `/otp/request`, `/otp/verify`, `/supabase/exchange`, `/register`, `/password/reset`, `/password/change`, `GET /me`, `POST /refresh`, `/logout` | `F1` |
| `/users`, `/admin/users` | `GET /`, `GET /{id}`, `PATCH /me`, `POST /me/avatar`, `POST/DELETE /{id}/follow`, `POST/DELETE /me/topics`, admin `DELETE /{id}`, `PATCH /{id}/role`, `/status`, `/verify`, `POST /{id}/reset-password` | `F1` |
| `/papers`, `/library` | `GET /papers`, `/{id}`, `POST /papers/import`, `POST /papers/ingest-batch`, `POST/DELETE /papers/{id}/save`, `POST /papers/{id}/upload-pdf`, `GET/POST /library/collections`, `POST/DELETE /collections/{id}/papers`, `PATCH /library/papers/{id}/notes` | `F3`, `F4` |
| `/posts` | `GET /` (`?feed=personalized|following|popular`), `POST /`, `POST /upload-image`, `GET/DELETE /{id}`, `POST /{id}/comments`, `POST /{id}/upvote`, `POST /{id}/report` | `F2` |
| `/search` | `POST /` (keyword/semantic/hybrid 4-panel MinHash+PageRank response), `GET /suggestions`, `GET /history` | `F5` |
| `/recommendations` | `GET /papers`, `GET /members`, `GET /papers/{id}/also-saved`, `POST /feedback` | `F6` |
| `/trends` | `GET /` (`?window_days=`), `GET /admin/flags`, `POST /admin/flags/{id}/review` | `F7` |
| `/assistant` | `GET /status`, `POST /chat`, `GET /conversations/{conv_id}` | `F8` |
| `/admin/analytics` | `GET /overview`, `/departments`, `/topics`, `/collaboration`, `/drilldown`, `/export` (CSV), `POST /export-parquet` | `F9` |
| `/university`, `/storage` | `GET /info`, `/schools`, `/departments`, `/programmes`, `/centres`, `/faculty-directory`, CRUD `/announcements`, `/carousel-slides`, `/ticker`, `/sync-official-news`; `/storage/status`, `/upload`, `/presign-upload`, `/objects/*`, `/list`, `/sync-lakehouse` | `F4`, Infra |

## Appendix D: Reproducibility & Local Setup Commands

```bash
# 1. Backend Environment, FastAPI Server (:8000), Evaluation & Pytest Suite
cd /Users/vemanahemanthbabu/Documents/datamining/backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
PYTHONPATH=. uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
PYTHONPATH=. .venv/bin/python3 scripts/run_evaluation.py
PYTHONPATH=. .venv/bin/pytest tests/test_backend.py -v

# 2. Frontend Client (:3000), Vitest Suite & Production Build
cd /Users/vemanahemanthbabu/Documents/datamining
npm install
npm run dev
npx vitest run
npm run build

# 3. Containerized Multi-Service Deployment (backend + Postgres + Redis + MinIO, plus optional full UI)
docker-compose up --build -d
docker-compose --profile full up --build -d
```

## Appendix E: Automated Verification Test Case Matrix

- **Backend Integration (`tests/test_backend.py` — 24 Passed, `64.42s`):** `test_health_and_root`, `test_auth_all_four_roles`, `test_users_directory`, `test_papers_and_save`, `test_community_post_and_upvote`, `test_f5_unified_search_four_panels`, `test_f6_recommendations`, `test_f7_trends_and_spikes`, `test_f8_research_assistant_rag`, `test_f9_warehouse_analytics_and_csv_export`, `test_post_image_upload_and_delete_cleanup`, `test_user_profile_avatar_upload_and_patch`, `test_official_chanakya_university_endpoints`, `test_admin_user_deletion_and_controls`, `test_admin_news_and_announcements_lifecycle`, `test_cloudflare_r2_storage_endpoints_and_s3_flow`, `test_paper_pdf_upload_and_admin_lakehouse_sync`, `test_vercel_serverless_entrypoint_import`, `test_real_mail_otp_login_register_and_password_reset`, `test_gemini_agent_rag_integration`, `test_v2_warehouse_star_join_and_olap_drilldown`, `test_v2_library_notes_topics_and_personalized_feed`, `test_v2_search_minhash_dedup_and_association_rules`, `test_v2_silver_parquet_lakehouse_integrity`.
- **Frontend Unit & Component (`tests/store.test.ts` [7] & `tests/components.test.tsx` [10] — 17 Passed, `983ms`):** Unauthenticated boot, session auth/logout, save toggling, discussion upvoting/creation, collection management, assistant citations, Supabase redirect recovery parser, `RoleBadge`, `PaperCard`, `PostCard`, `PostImageGallery`, `ProfilePhotoEditModal`, `UniversityNewsSection`, `ChanakyaSocialFollow`.

## Appendix F: Pre-Built Demonstration Accounts & Runtime Verification

All **59** pre-built user accounts authenticate through the unified SSO portal (`/auth`) with automatic role routing:

- **Primary Accounts (`Chanakya@2026` / Admin `Admin@Chanakya2026`):** `aarav.sharma@chanakyauniversity.edu.in` (`student`), `ananya.deshpande@chanakyauniversity.edu.in` (`student`), `shobana.p@chanakyauniversity.edu.in` (`faculty`), `h.subramanya@chanakyauniversity.edu.in` (`faculty`), `krishna.k@chanakyauniversity.edu.in` (`researcher`), `arjun.rao@chanakyauniversity.edu.in` (`researcher`), `registrar@chanakyauniversity.edu.in` (`admin`).
- **Quick Demo Accounts (`demo123`):** `student@demo.edu`, `faculty@demo.edu`, `researcher@demo.edu`, `admin@demo.edu`, `student@chanakyauniversity.edu.in`, `admin@chanakyauniversity.edu.in`, plus `46` additional cohort scholar profiles.
- **Live Cloud URL:** `https://chanakya-research-commons-dmw-proje.vercel.app` (attach runtime captures from `/search`, `/admin/analytics`, `/recommendations`, `/trends`, `/assistant`, and `/docs` prior to binding).
