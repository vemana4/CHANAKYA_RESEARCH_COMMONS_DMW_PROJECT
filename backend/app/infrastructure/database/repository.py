import json
import os
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from app.config import settings

class OperationalDatabase:
    """Operational database repository managing ACID data structures, schemas, and in-memory caches."""
    
    def __init__(self, db_file: Optional[str] = None):
        self.db_file = db_file or os.path.join(settings.DATA_DIR, "operational_store.json")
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
        
        self.load()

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
