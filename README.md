# Chanakya Research Commons — Institutional Scholarly Intelligence Platform

Chanakya Research Commons is a full-stack academic discovery, collaborative research library, data mining, and analytical warehouse platform designed for **Chanakya University, Bengaluru**.

Live Production Deployment: **https://chanakya-research-commons-dmw-proje.vercel.app**

---

## Core Features (F1 – F9)

1. **F1: Unified Institutional Authentication & Pre-Built Scholar Personas**
   - Single unified `/auth` experience (`src/pages/auth/AuthPage.tsx`) supporting password login, Supabase Email OTP + Resend SMTP fallback (`/api/v1/auth/otp/send`, `/api/v1/auth/supabase/exchange`), and institutional registration (`/api/v1/auth/register`) with RBAC (`student`, `researcher`, `faculty`, `admin`).
   - Pre-built institutional accounts across Chanakya University Schools (`@chanakyauniversity.edu.in`) plus demo accounts (`@demo.edu`) synced to Supabase & `operational_store.json`.
2. **F2: Community Research Discussions & Follow Feed**
   - Scholarly posts (`project_update`, `collaboration`, `publication`, `event`, `discussion`), image uploads backed by Cloudflare R2 / local storage (`/api/v1/posts/upload-image`), threaded comments/upvotes, mentor/peer follow graph, and feed modes (`?feed=latest|popular|personalized|following`).
3. **F3: Personal Scholar Library, Collections & Notes**
   - Save/unsave papers (`POST/DELETE /api/v1/papers/{id}/save`), create collections (`POST /api/v1/library/collections`), add/remove papers (`POST/DELETE /api/v1/library/collections/{id}/papers`), export BibTeX/RIS citations, and persist private methodology notes (`PATCH /api/v1/library/papers/{id}/notes`).
4. **F4: Medallion Lakehouse Ingestion (arXiv, OpenAlex, Crossref -> Bronze / Silver / Gold)**
   - Live paper identifier resolution (`POST /api/v1/papers/import` for DOI/arXiv IDs) and admin batch ingestion (`POST /api/v1/papers/ingest-batch`).
   - **Bronze** (`backend/data/lakehouse/bronze/`): raw unchanged XML/JSON payloads from upstream APIs.
   - **Silver** (`backend/data/lakehouse/silver/papers_silver.parquet`): normalized, schema-checked, MinHash+LSH deduplicated Parquet table.
   - **Gold** (`backend/data/lakehouse/gold/*.parquet` & `backend/data/warehouse.duckdb`): Star Schema analytical warehouse (`fact_research_activity`, `dim_department`, `dim_paper`, `dim_user`, `dim_topic`).
5. **F5: Hybrid Semantic + Lexical Search with Entity Resolution**
   - `HybridSearchEngine` (`backend/ml/search/hybrid_search.py`) combining corpus-wide **TF-IDF cosine similarity**, **domain synonym expansion**, **BM25 lexical scoring**, **pure-Python Citation PageRank**, **recency priors**, and **MinHash (64-hash, 16x4 LSH) near-duplicate merging** (`/api/v1/search`, Upstash Redis caching).
6. **F6: Personalized Recommendations & Association Rules**
   - `RecommenderEngine` (`backend/ml/recommendations/recommender.py`): **User-User Jaccard Collaborative Filtering**, content-interest matching, cold-start onboarding recommendations, **collaborator discovery** (`/api/v1/recommendations/members`), and **Co-Save Association Rule Mining** (`support`, `confidence`, `lift` on `/api/v1/recommendations/papers/{id}/also-saved`).
7. **F7: Live Sliding-Window Trends & Spam/Anomaly Watchdog**
   - `TrendAndSpamDetector` (`backend/ml/anomaly_detection/trend_detector.py`): DuckDB sliding-window growth & Poisson **Z-score spike detection** (`GET /api/v1/trends`), MinHash duplicate cluster alerts, spam burst/promotional keyword detection (`/api/v1/trends/admin/flags`), and moderator review workflow.
8. **F8: Grounded Institutional AI Research Assistant (RAG + Gemini)**
   - `ResearchAssistantRAG` (`backend/rag/research_assistant.py`) powered by **Google Gemini** (`gemini-3.6-flash` / Interactions + `generateContent` with offline extractive synthesis fallback) grounded strictly in Chanakya Library passages (`[1]..[k]` verifiable paper & section citations).
9. **F9: Institutional DuckDB Star-Schema OLAP & CSV/Parquet Analytics**
   - Admin dashboard (`src/pages/dashboards/AdminDashboard.tsx`) connected to `/api/v1/admin/analytics/*`: Star Join department rankings, top research topics, cross-department collaboration matrix, interactive 3-level **OLAP Drill-Down (`University -> Department -> Topic -> Member`)**, and live DuckDB CSV export (`/api/v1/admin/analytics/export`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS, Recharts, Lucide Icons, Vite |
| **Backend API** | FastAPI, Pydantic v2, PyJWT, Passlib/bcrypt, HTTPX |
| **ML & Data Mining** | Pure-Python MinHash/LSH, Citation PageRank, TF-IDF Cosine + BM25, User-User CF, Association Rules (`support`, `confidence`, `lift`), Poisson Z-score Anomaly Detector |
| **Lakehouse & OLAP** | DuckDB Star Schema + Parquet (`Bronze` -> `Silver` -> `Gold`), Upstash Redis cache |
| **Auth & Storage** | Supabase Auth & PostgreSQL sync, Cloudflare R2 object storage (with local disk fallback), Google Gemini RAG |
| **Deployment** | Vercel Serverless Python (`api/index.py`) + Static SPA (`vite.config.ts`) & Docker Compose (`docker-compose.yml`) |

---

## Quick Start (Local Development)

### 1. Backend (FastAPI + DuckDB Lakehouse)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r ../requirements.txt

# Configure environment variables (copy .env.example or set SUPABASE_URL, GEMINI_API_KEY, JWT_SECRET)
cp .env.example .env  # optional for external keys; local operational store works out of the box

# Optional: refresh seeded saves, Bronze/Silver/Gold lakehouse, DuckDB star schema & ground truth
PYTHONPATH=. python3 scripts/seed_lakehouse_and_interactions.py

# Start backend on port 8000
PYTHONPATH=. uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)

```bash
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api` requests cleanly via `VITE_API_BASE_URL` or `http://127.0.0.1:8000/api/v1`.

### 3. Docker Compose (Backend + Postgres + Redis + MinIO + Frontend)

```bash
docker compose up --build
```

---

## Pre-Built Institutional Accounts

Use the unified `/auth` page (`http://localhost:5173/auth` or live `/auth`) with email + password or OTP:

| Persona | Institutional Email (`@chanakyauniversity.edu.in`) | Password | Role |
| :--- | :--- | :--- | :--- |
| **Dean / Faculty** | `h.subramanya@chanakyauniversity.edu.in` | `Chanakya@2026` | `faculty` |
| **Faculty** | `shobana.p@chanakyauniversity.edu.in` | `Chanakya@2026` | `faculty` |
| **Researcher** | `krishna.k@chanakyauniversity.edu.in` | `Chanakya@2026` | `researcher` |
| **Researcher** | `arjun.rao@chanakyauniversity.edu.in` | `Chanakya@2026` | `researcher` |
| **Student** | `aarav.sharma@chanakyauniversity.edu.in` | `Chanakya@2026` | `student` |
| **Student** | `ananya.deshpande@chanakyauniversity.edu.in` | `Chanakya@2026` | `student` |
| **University Admin** | `registrar@chanakyauniversity.edu.in` | `Admin@Chanakya2026` | `admin` |

*(Quick-fill demo role presets are also seeded as `student@demo.edu`, `researcher@demo.edu`, `faculty@demo.edu`, and `admin@demo.edu` with password `demo123`.)*

---

## Reproducible Evaluation & Verification

Run the automated IR, Entity Resolution, Recommender, Anomaly Detection, and DuckDB Lakehouse benchmark (`backend/scripts/run_evaluation.py` against `backend/data/ground_truth/evaluation_benchmark.json`):

```bash
cd backend
PYTHONPATH=. .venv/bin/python3 scripts/run_evaluation.py
```

Latest reproduced benchmark highlights (`514` papers, `59` users, `321` co-save records, `2,086` DuckDB events):

| Module | Metric | Baseline | System v2 |
| :--- | :--- | :--- | :--- |
| **F5 Search** (10 Queries) | `P@5` / `MRR` / `nDCG@10` / Latency | Keyword: `0.260` / `0.809` / `0.507` (`149.4ms`) | Hybrid (TF-IDF + PageRank): **`0.420`** / **`0.917`** / **`0.718`** (`11.6ms`) |
| **F5 Entity Resolution** | `Precision` / `Recall` / `F1` | Exact DOI Only: `1.000` / `0.100` / `0.182` | MinHash + LSH (16x4): **`0.909`** / **`1.000`** / **`0.952`** |
| **F6 Recommender** (10 Holdouts) | `P@5` / `Recall@5` / `nDCG@5` | Popularity: `0.020` / `0.050` / `0.031` | Hybrid CF: **`0.160`** / **`0.400`** / **`0.277`** (`50` Assoc Rules, Mean Lift **`2.239`**) |
| **F7 Anomaly & Trends** | `Precision` / `Recall` / `F1` | — | Spam: **`1.000`** / **`1.000`** / **`1.000`** · Spikes: **`0.667`** / **`1.000`** / **`0.800`** |
| **F9 DuckDB Star OLAP** | Star Join + 3-Level Drill-Down | — | `5` aligned depts (`3.85ms`), Drill-down (`2.89ms`, `L2=9` topics / `L3=20` members), Bronze=`8` / Silver=`True` / Gold=`4` Parquet |

Run full backend and frontend test suites:

```bash
# Backend pytest suite
cd backend && PYTHONPATH=. .venv/bin/pytest tests/test_backend.py -v

# Frontend unit tests & production bundle
npm test -- --run && npm run build
```
