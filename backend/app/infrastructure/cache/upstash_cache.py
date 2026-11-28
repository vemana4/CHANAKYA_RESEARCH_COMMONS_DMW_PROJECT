import json
import time
from typing import Any, Optional
import httpx
from app.config import settings

class UpstashCache:
    """Upstash Serverless Redis client with fallback in-memory dictionary cache.
    Uses standard Upstash REST command protocol: POST / with [COMMAND, ...args]
    """
    
    def __init__(self):
        self.rest_url = settings.UPSTASH_REDIS_REST_URL
        self.rest_token = settings.UPSTASH_REDIS_REST_TOKEN
        self.local_cache = {} # key -> (val, expire_at)
        self.is_connected = bool(self.rest_url and self.rest_token)

    def get(self, key: str) -> Optional[Any]:
        if self.is_connected:
            try:
                headers = {
                    "Authorization": f"Bearer {self.rest_token}",
                    "Content-Type": "application/json"
                }
                resp = httpx.post(
                    self.rest_url,
                    headers=headers,
                    json=["GET", key],
                    timeout=2.0
                )
                if resp.status_code == 200:
                    raw = resp.json().get("result")
                    if raw:
                        return json.loads(raw)
            except Exception as e:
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
                headers = {
                    "Authorization": f"Bearer {self.rest_token}",
                    "Content-Type": "application/json"
                }
                command = ["SET", key, val_str]
                if ttl_seconds:
                    command.extend(["EX", ttl_seconds])
                httpx.post(
                    self.rest_url,
                    headers=headers,
                    json=command,
                    timeout=2.5
                )
            except Exception as e:
                pass
        
        # Local fallback
        expire_at = time.time() + ttl_seconds if ttl_seconds else None
        self.local_cache[key] = (value, expire_at)

    def cmd(self, *parts: Any) -> Optional[Any]:
        """Execute an arbitrary Upstash Redis REST command (e.g., INCR, ZINCRBY, LPUSH)."""
        if self.is_connected:
            try:
                headers = {
                    "Authorization": f"Bearer {self.rest_token}",
                    "Content-Type": "application/json",
                }
                resp = httpx.post(
                    self.rest_url,
                    headers=headers,
                    json=list(parts),
                    timeout=2.0,
                )
                if resp.status_code == 200:
                    return resp.json().get("result")
            except Exception:
                pass
        return None

    def delete(self, key: str):
        if self.is_connected:
            try:
                headers = {
                    "Authorization": f"Bearer {self.rest_token}",
                    "Content-Type": "application/json",
                }
                httpx.post(
                    self.rest_url,
                    headers=headers,
                    json=["DEL", key],
                    timeout=2.0,
                )
            except Exception:
                pass
        self.local_cache.pop(key, None)

# Global singleton
cache = UpstashCache()
