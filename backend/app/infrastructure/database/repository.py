import json
import os
import uuid
import httpx
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from app.config import settings

class OperationalDatabase:
    """Operational database repository managing ACID data structures, schemas, and in-memory caches.
    Pipes read/write mutations directly to Supabase cloud PostgreSQL with local ACID fallback.
    """
    
    def __init__(self, db_file: Optional[str] = None):
        self.db_file = db_file or os.path.join(settings.DATA_DIR, "operational_store.json")
        self.university: Dict[str, Any] = {}
        self.schools: List[Dict[str, Any]] = []
        self.departments: List[Dict[str, Any]] = []
        self.programmes: List[Dict[str, Any]] = []
        self.centres: List[Dict[str, Any]] = []
        self.faculty_profiles: List[Dict[str, Any]] = []
        self.announcements: List[Dict[str, Any]] = []
        self.carousel_slides: List[Dict[str, Any]] = []
        self.ticker_announcements: List[Dict[str, Any]] = []
        self.users: Dict[str, Dict[str, Any]] = {}
        self.profiles: Dict[str, Dict[str, Any]] = {}
        self.papers: Dict[str, Dict[str, Any]] = {}
        self.saves: Dict[str, Dict[str, Any]] = {} # key: f"{user_id}_{paper_id}"
        self.collections: Dict[str, Dict[str, Any]] = {}
        self.posts: Dict[str, Dict[str, Any]] = {}
        self.comments: Dict[str, Dict[str, Any]] = {}
        self.follows: Dict[str, set] = {} # follower_id -> set of followed_ids
        self.search_history: List[Dict[str, Any]] = []
        self.trends: Dict[str, Dict[str, Any]] = {}
        self.moderation_flags: List[Dict[str, Any]] = []
        self.assistant_conversations: Dict[str, Dict[str, Any]] = {}
        self.audit_log: List[Dict[str, Any]] = []
        self.outbox_events: List[Dict[str, Any]] = []
        
        self.supabase_headers = {
            "apikey": settings.SUPABASE_ANON_KEY or "",
            "Authorization": f"Bearer {settings.SUPABASE_ANON_KEY or ''}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates"
        } if settings.SUPABASE_URL and settings.SUPABASE_ANON_KEY else None
        
        # 1. Load local state first
        self.load()
        # 2. Sync from Supabase if online
        self.sync_from_supabase()

    def sync_from_supabase(self):
        """Fetch latest records from Supabase cloud database."""
        if not self.supabase_headers or not settings.SUPABASE_URL:
            return
        try:
            with httpx.Client(timeout=4.0) as client:
                # Users
                resp = client.get(f"{settings.SUPABASE_URL}/rest/v1/users?select=*&limit=1000", headers=self.supabase_headers)
                if resp.status_code == 200:
                    for u in resp.json():
                        uid = u.get("id", "")
                        if uid.startswith("usr-synth-") and u.get("role") in ("faculty", "researcher"):
                            continue
                        if uid and u.get("email"):
                            self.users[uid] = u
                # Papers
                resp = client.get(f"{settings.SUPABASE_URL}/rest/v1/papers?select=*&limit=1000", headers=self.supabase_headers)
                if resp.status_code == 200:
                    for p in resp.json():
                        pid = p.get("id", "")
                        if (
                            not pid
                            or pid.startswith("paper-synth-")
                            or pid.startswith("paper-dup-")
                            or pid in ("paper-001", "paper-chanakya-001")
                        ):
                            continue
                        existing_p = self.papers.get(pid, {})
                        merged_p = {**existing_p, **{k: v for k, v in p.items() if v is not None}}
                        self.papers[pid] = merged_p
                # Profiles
                resp = client.get(f"{settings.SUPABASE_URL}/rest/v1/profiles?select=*&limit=500", headers=self.supabase_headers)
                if resp.status_code == 200:
                    for prof in resp.json():
                        uid = prof.get("user_id", "")
                        if uid.startswith("usr-synth-") and prof.get("role") in ("faculty", "researcher"):
                            continue
                        if uid:
                            existing_prof = self.profiles.get(uid, {})
                            self.profiles[uid] = {**existing_prof, **{k: v for k, v in prof.items() if v is not None}}
        except Exception as e:
            print(f"[OperationalDatabase] Supabase sync notice: {e}")

    def find_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        """Look up user locally and refresh from Supabase if not cached on this worker."""
        target = (email or "").strip().lower()
        if not target:
            return None
        for u in self.users.values():
            if u.get("email", "").strip().lower() == target:
                return u
        if self.supabase_headers and settings.SUPABASE_URL:
            try:
                with httpx.Client(timeout=3.5) as client:
                    resp = client.get(
                        f"{settings.SUPABASE_URL}/rest/v1/users",
                        headers=self.supabase_headers,
                        params={"email": f"ilike.{target}", "select": "*", "limit": "1"},
                    )
                    if resp.status_code == 200:
                        rows = resp.json()
                        if rows:
                            u = rows[0]
                            self.users[u["id"]] = u
                            return u
            except Exception as e:
                print(f"[OperationalDatabase] Supabase user lookup note: {e}")
        return None

    def sync_user_account(self, user_record: Dict[str, Any], profile_record: Dict[str, Any]):
        """Sync user + profile records to Supabase users/profiles tables."""
        self.mutate_supabase("users", {
            "id": user_record["id"],
            "email": user_record["email"],
            "password_hash": user_record["password_hash"],
            "role": user_record["role"],
            "status": user_record.get("status", "active"),
        })
        self.mutate_supabase("profiles", {
            "user_id": user_record["id"],
            "name": profile_record.get("name", "Scholar"),
            "role": user_record["role"],
            "department": profile_record.get("department", "Computer Science & Engineering"),
            "designation": profile_record.get("designation", ""),
            "research_interests": profile_record.get("research_interests", []),
            "bio": profile_record.get("bio", ""),
        })

    def mutate_supabase(self, table: str, payload: Any):
        """Fire-and-forget or synchronous push of mutations to Supabase cloud."""
        if not self.supabase_headers or not settings.SUPABASE_URL:
            return
        try:
            with httpx.Client(timeout=3.0) as client:
                client.post(
                    f"{settings.SUPABASE_URL}/rest/v1/{table}",
                    headers=self.supabase_headers,
                    json=payload if isinstance(payload, list) else [payload]
                )
        except Exception as e:
            print(f"[OperationalDatabase] Supabase mutation error ({table}): {e}")

    def delete_supabase(self, table: str, query_params: str):
        """Send DELETE mutation to Supabase cloud PostgreSQL."""
        if not self.supabase_headers or not settings.SUPABASE_URL:
            return
        try:
            with httpx.Client(timeout=3.0) as client:
                client.delete(
                    f"{settings.SUPABASE_URL}/rest/v1/{table}?{query_params}",
                    headers=self.supabase_headers
                )
        except Exception as e:
            print(f"[OperationalDatabase] Supabase deletion error ({table}): {e}")

    def delete_user(self, user_id: str, admin_id: str) -> bool:
        """Cascade deletion of a user across users, profiles, posts, saves, follows, collections, and Supabase."""
        if user_id not in self.users and user_id not in self.profiles:
            return False
        
        target_user = self.users.get(user_id, {})
        target_prof = self.profiles.get(user_id, {})
        
        # 1. Remove from operational users and profiles
        self.users.pop(user_id, None)
        self.profiles.pop(user_id, None)

        # 2. Cascade delete saves
        keys_to_del = [k for k in self.saves if k.startswith(f"{user_id}_") or k.endswith(f"_{user_id}")]
        for k in keys_to_del:
            self.saves.pop(k, None)

        # 3. Cascade clean follows
        self.follows.pop(user_id, None)
        for u_id in list(self.follows.keys()):
            if user_id in self.follows[u_id]:
                self.follows[u_id].remove(user_id)

        # 4. Cascade delete user collections
        cols_to_del = [cid for cid, col in self.collections.items() if col.get("createdBy") == user_id or col.get("createdBy") == target_prof.get("name")]
        for cid in cols_to_del:
            self.collections.pop(cid, None)

        # 5. Cascade clean posts authored by user
        posts_to_del = [pid for pid, post in self.posts.items() if post.get("author_id") == user_id or post.get("authorId") == user_id]
        for pid in posts_to_del:
            self.posts.pop(pid, None)

        # 6. Audit event
        self.record_audit(
            actor_id=admin_id,
            action="ADMIN_DELETE_USER",
            resource=user_id,
            details={
                "deleted_email": target_user.get("email", ""),
                "deleted_name": target_prof.get("name", target_user.get("name", "")),
                "deleted_role": target_user.get("role", "")
            }
        )

        # 7. Persist local store
        self.save()

        # 8. Sync deletion to Supabase
        self.delete_supabase("profiles", f"user_id=eq.{user_id}")
        self.delete_supabase("users", f"id=eq.{user_id}")

        # 9. Update DuckDB
        try:
            from warehouse.duckdb.warehouse_engine import warehouse
            warehouse.refresh_mart(self)
        except Exception:
            pass

        return True

    def record_audit(self, actor_id: str, action: str, resource: str, details: Optional[Dict[str, Any]] = None):
        event = {
            "id": f"audit-{uuid.uuid4().hex[:10]}",
            "actor_id": actor_id,
            "action": action,
            "resource": resource,
            "details": details or {},
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        self.audit_log.append(event)
        self.mutate_supabase("audit_events", event)
        return event

    def publish_outbox(self, event_type: str, actor_id: str, payload: Dict[str, Any]):
        """Transactional outbox event generator."""
        outbox_entry = {
            "event_id": f"evt-{uuid.uuid4().hex[:12]}",
            "event_type": event_type,
            "occurred_at": datetime.now(timezone.utc).isoformat(),
            "actor_id": actor_id,
            "payload": payload,
            "status": "PENDING"
        }
        self.outbox_events.append(outbox_entry)
        return outbox_entry

    def save(self):
        """Persist state to JSON disk storage."""
        data = {
            "university": self.university,
            "schools": self.schools,
            "departments": self.departments,
            "programmes": self.programmes,
            "centres": self.centres,
            "faculty_profiles": self.faculty_profiles,
            "announcements": self.announcements,
            "carousel_slides": self.carousel_slides,
            "ticker_announcements": self.ticker_announcements,
            "users": self.users,
            "profiles": self.profiles,
            "papers": self.papers,
            "saves": self.saves,
            "collections": self.collections,
            "posts": self.posts,
            "comments": self.comments,
            "follows": {k: list(v) for k, v in self.follows.items()},
            "search_history": self.search_history[-500:],
            "trends": self.trends,
            "moderation_flags": self.moderation_flags,
            "assistant_conversations": self.assistant_conversations,
            "audit_log": self.audit_log[-1000:],
            "outbox_events": self.outbox_events[-500:]
        }
        try:
            with open(self.db_file, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2, default=str)
        except Exception as e:
            print(f"[OperationalDatabase] Warning during save: {e}")

    def load(self):
        """Load state from JSON disk storage if exists."""
        if not os.path.exists(self.db_file):
            return
        try:
            with open(self.db_file, "r", encoding="utf-8") as f:
                data = json.load(f)
                self.university = data.get("university", {})
                self.schools = data.get("schools", {})
                self.departments = data.get("departments", {})
                self.programmes = data.get("programmes", {})
                self.centres = data.get("centres", [])
                self.faculty_profiles = data.get("faculty_profiles", {})
                self.announcements = data.get("announcements", [])
                self.carousel_slides = data.get("carousel_slides", [])
                self.ticker_announcements = data.get("ticker_announcements", [])
                self.users = data.get("users", {})
                self.profiles = data.get("profiles", {})
                self.papers = data.get("papers", {})
                self.saves = data.get("saves", {})
                self.collections = data.get("collections", {})
                self.posts = data.get("posts", {})
                self.comments = data.get("comments", {})
                self.follows = {k: set(v) for k, v in data.get("follows", {}).items()}
                self.search_history = data.get("search_history", [])
                self.trends = data.get("trends", {})
                self.moderation_flags = data.get("moderation_flags", [])
                self.assistant_conversations = data.get("assistant_conversations", {})
                self.audit_log = data.get("audit_log", [])
                self.outbox_events = data.get("outbox_events", [])
        except Exception as e:
            print(f"[OperationalDatabase] Warning during load: {e}")

# Global singleton repository
db = OperationalDatabase()
