import json
import time
from typing import Any, Optional
import httpx
from app.config import settings

class UpstashCache:
    """Upstash Serverless Redis client with fallback in-memory dictionary cache."""
    
    def __init__(self):
        self.rest_url = settings.UPSTASH_REDIS_REST_URL
        self.rest_token = settings.UPSTASH_REDIS_REST_TOKEN
        self.local_cache = {} # key -> (val, expire_at)
        self.is_connected = bool(self.rest_url and self.rest_token)

    def get(self, key: str) -> Optional[Any]:
        if self.is_connected:
            try:
                headers = {"Authorization": f"Bearer {self.rest_token}"}
                resp = httpx.get(f"{self.rest_url}/get/{key}", headers=headers, timeout=2.0)
                if resp.status_code == 200:
                    data = resp.json().get("result")
                    return json.loads(data) if data else None
            except Exception:
                pass # fallback to local
        
        # Local fallback
        if key in self.local_cache:
            val, expire_at = self.local_cache[key]
            if expire_at is None or time.time() < expire_at:
                return val
            else:
                del self.local_cache[key]
        return None

    def set(self, key: str, value: Any, ttl_seconds: Optional[int] = 300):
        val_str = json.dumps(value)
        if self.is_connected:
            try:
                headers = {"Authorization": f"Bearer {self.rest_token}"}
                url = f"{self.rest_url}/set/{key}/{val_str}"
                if ttl_seconds:
                    url += f"?ex={ttl_seconds}"
                httpx.get(url, headers=headers, timeout=2.0)
            except Exception:
                pass
        
        # Local fallback
        expire_at = time.time() + ttl_seconds if ttl_seconds else None
        self.local_cache[key] = (value, expire_at)

# Global singleton
cache = UpstashCache()
