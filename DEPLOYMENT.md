# Cloud Deployment Guide: Vercel, Render & Cloudflare R2 Object Storage

This repository is configured for **Cloudflare R2** object storage and supports deployment on **Vercel** (`vercel.json` + `api/index.py`) and **Render** (`render.yaml` + `backend/Dockerfile`), or a split deployment (**Frontend on Vercel + Backend on Render**).

---

## 1. Configure Cloudflare R2 Object Storage

1. Sign in to the Cloudflare Dashboard → **R2 Object Storage** → **Create bucket**:
   - Name the bucket `chanakya-research-papers` (or update `R2_BUCKET_NAME`).
2. Create an **R2 API Token** (`Manage R2 API Tokens` → **Create API Token** → **Object Read & Write** scoped to your bucket) and copy:
   - `R2_ACCOUNT_ID`
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`
   - `R2_ENDPOINT_URL`: `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`
3. *(Optional, recommended for direct CDN image/PDF delivery)* Enable **Public Access (`r2.dev` subdomain)** or attach a **Custom Domain** under the bucket's **Settings** tab and set `R2_PUBLIC_URL` (e.g. `https://pub-xxxxxxxx.r2.dev`).
   - If `R2_PUBLIC_URL` is left blank, uploaded objects are automatically served cleanly through the backend proxy route `/api/v1/storage/objects/{key}`.
4. *(Required only if using direct browser `PUT` via `/api/v1/storage/presign-upload`)* Add a bucket **CORS Policy** in Cloudflare R2 Settings:
   ```json
   [
     {
       "AllowedOrigins": ["https://*.vercel.app", "https://*.onrender.com", "http://localhost:3000"],
       "AllowedMethods": ["GET", "PUT", "HEAD"],
       "AllowedHeaders": ["*"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

---

## 2. Option A: Deploy Full-Stack on Vercel (Single Project)

1. Push the repository to GitHub (make sure `backend/.env` is excluded — `.gitignore` ignores it).
2. In **Vercel Dashboard** → **Add New Project** → import this GitHub repository:
   - Framework Preset is automatically detected as **Vite** (`vercel.json` handles SPA routing and `/api/*` → `api/index.py` serverless FastAPI routing using the slim root `requirements.txt`).
   - Leave `VITE_API_URL` unset so production requests automatically route same-origin to `/api/v1`.
3. Add Environment Variables in **Vercel Project Settings → Environment Variables**:
   - `ENVIRONMENT=production`
   - `SECRET_KEY=<strong-random-string>`
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`
   - `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_ENDPOINT_URL`, `R2_PUBLIC_URL` (optional)
4. Click **Deploy**.
   - **Limits note:** Vercel Serverless Functions have a 4.5 MB request payload limit (use `POST /api/v1/storage/presign-upload` for files > 4.5 MB directly to R2) and ephemeral `/tmp` local storage outside Cloudflare R2 / Supabase.

---

## 3. Option B: Deploy on Render (`render.yaml` Blueprint) or Hybrid Vercel Frontend + Render Backend

Render runs the long-lived container (`backend/Dockerfile`), keeps DuckDB/Gold Parquet on persistent container storage, and runs the 15-minute `OfficialNewsSyncService` daemon automatically:

1. In **Render Dashboard** → **New +** → **Blueprint** → connect this repository (`render.yaml`).
   - Creates `chanakya-research-api` (Docker FastAPI Web Service with `/health` health check) and `chanakya-research-web` (Static Vite SPA).
2. Fill in your `SUPABASE_*`, `UPSTASH_REDIS_*`, and `R2_*` environment variables on `chanakya-research-api`.
3. *(Optional Hybrid)* To host **Frontend on Vercel** and **Backend on Render**:
   - Deploy `chanakya-research-api` on Render first, copy its URL (`https://chanakya-research-api.onrender.com`), then set `VITE_API_URL=https://chanakya-research-api.onrender.com/api/v1` in Vercel Environment Variables and set `FRONTEND_URL=https://your-app.vercel.app` on Render.

---

## 4. Verify Cloudflare R2 Integration After Deploy

- Open `https://<your-api-or-app>/api/v1/storage/status?verify=true`: confirms `"provider": "cloudflare_r2"` and `"remote_reachable": true`.
- Open **Admin Dashboard → Cloudflare R2 Object Storage & Lakehouse Backup** and click **Sync Gold Parquet to R2** to back up DuckDB Gold Parquet marts (`lakehouse/gold/*.parquet`) and `backups/operational_store.json` to your R2 bucket.
