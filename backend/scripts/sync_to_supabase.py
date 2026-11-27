import json
import httpx
import time
from app.config import settings

def sync_all():
    print(f"Connecting to Supabase at {settings.SUPABASE_URL}...")
    headers = {
        "apikey": settings.SUPABASE_ANON_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_ANON_KEY}",
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates"
    }

    with open("data/operational_store.json") as f:
        data = json.load(f)

    # 1. Sync Users
    users_batch = []
    for u in data.get("users", {}).values():
        users_batch.append({
            "id": u["id"],
            "email": u["email"],
            "password_hash": u["password_hash"],
            "role": u["role"],
            "status": "active"
        })
    print(f"Syncing {len(users_batch)} users...")
    resp = httpx.post(f"{settings.SUPABASE_URL}/rest/v1/users", headers=headers, json=users_batch, timeout=15.0)
    print("Users sync status:", resp.status_code)

    # 2. Sync Profiles
    profiles_batch = []
    for uid, p in data.get("profiles", {}).items():
        profiles_batch.append({
            "user_id": uid,
            "name": p.get("name", "Scholar"),
            "role": p.get("role", "student"),
            "department": p.get("department", "School of Mathematics and Computing"),
            "designation": p.get("designation", "Researcher"),
            "research_interests": p.get("research_interests", []),
            "bio": p.get("bio", ""),
            "publications_count": p.get("publications_count", 0)
        })
    print(f"Syncing {len(profiles_batch)} profiles...")
    resp = httpx.post(f"{settings.SUPABASE_URL}/rest/v1/profiles", headers=headers, json=profiles_batch, timeout=15.0)
    print("Profiles sync status:", resp.status_code)

    # 3. Sync Papers in batches of 50
    papers = list(data.get("papers", {}).values())
    print(f"Syncing {len(papers)} papers in batches of 50...")
    batch_size = 50
    for i in range(0, len(papers), batch_size):
        chunk = papers[i:i+batch_size]
        clean_chunk = []
        for p in chunk:
            clean_chunk.append({
                "id": p["id"],
                "title": p["title"],
                "abstract": p["abstract"],
                "authors": p.get("authors", []),
                "year": p.get("year", 2026),
                "doi": p.get("doi", ""),
                "primary_source": p.get("primary_source", "arXiv"),
                "sources": p.get("sources", ["arXiv"]),
                "citation_count": p.get("citation_count", 0),
                "pdf_url": p.get("pdf_url", "")
            })
        resp = httpx.post(f"{settings.SUPABASE_URL}/rest/v1/papers", headers=headers, json=clean_chunk, timeout=20.0)
        print(f"Papers batch {i//batch_size + 1}/{(len(papers)+batch_size-1)//batch_size} status:", resp.status_code)
        time.sleep(0.1)

    # 4. Sync Posts in batches of 100
    posts = list(data.get("posts", {}).values())
    print(f"Syncing top 200 posts to Supabase...")
    for i in range(0, min(200, len(posts)), 50):
        chunk = posts[i:i+50]
        clean_posts = []
        for p in chunk:
            author_id = p.get("author", {}).get("id") if isinstance(p.get("author"), dict) else p.get("author_id", "usr-student-001")
            clean_posts.append({
                "id": p["id"],
                "title": p["title"][:250],
                "content": p["content"],
                "author_id": author_id,
                "attached_paper_id": p.get("attached_paper_id"),
                "tags": p.get("tags", []),
                "upvotes": p.get("upvotes", 1)
            })
        resp = httpx.post(f"{settings.SUPABASE_URL}/rest/v1/posts", headers=headers, json=clean_posts, timeout=20.0)
        print(f"Posts batch {i//50 + 1} status:", resp.status_code)

    print("\nSUPABASE SYNC COMPLETED SUCCESSFULLY!")

if __name__ == "__main__":
    sync_all()
