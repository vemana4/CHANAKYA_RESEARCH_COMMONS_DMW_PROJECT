import os
import json
import re
import html
import urllib.request
import asyncio
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from app.config import settings
from app.infrastructure.database.repository import db
from app.infrastructure.storage.r2_storage import r2_storage

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
}

_repo_news_dir = os.path.abspath(
    os.path.join(os.path.dirname(__file__), '../../../public/official/news')
)
PUBLIC_OFFICIAL_NEWS_DIR = _repo_news_dir
try:
    os.makedirs(PUBLIC_OFFICIAL_NEWS_DIR, exist_ok=True)
    if settings.IS_SERVERLESS:
        PUBLIC_OFFICIAL_NEWS_DIR = os.path.join(settings.DATA_DIR, "official_news_cache")
        os.makedirs(PUBLIC_OFFICIAL_NEWS_DIR, exist_ok=True)
except OSError:
    PUBLIC_OFFICIAL_NEWS_DIR = os.path.join(settings.DATA_DIR, "official_news_cache")
    os.makedirs(PUBLIC_OFFICIAL_NEWS_DIR, exist_ok=True)

class OfficialNewsSyncService:
    def __init__(self):
        self.last_synced_at: Optional[str] = None
        self.last_sync_status: str = "IDLE"
        self.total_synced_count: int = 0
        self.new_items_added: int = 0
        self.is_running: bool = False

    def categorize_post(self, title: str, content: str) -> str:
        text = f"{title} {content}".lower()
        if any(w in text for w in ['mou', 'partnership', 'delegation', 'consortium', 'collaborat', 'exchange']):
            return 'Global MoU & Partnership'
        if any(w in text for w in ['grant', 'award', 'icmr', 'dst', 'biotech', 'discovery', 'laboratory', 'patent']):
            return 'Research Milestone'
        if any(w in text for w in ['conference', 'roundtable', 'symposium', 'seminar', 'conclave', 'workshop']):
            return 'Academic Conference'
        if any(w in text for w in ['publication', 'article', 'paper', 'journal', 'book', 'monograph', 'newsletter', 'ascent']):
            return 'Research Publication'
        if any(w in text for w in ['temple', 'lecture', 'iks', 'sanskrit', 'cultural', 'heritage', 'indian knowledge']):
            return 'Distinguished Lecture & IKS'
        if any(w in text for w in ['open day', 'convocation', 'celebration', 'fest', 'sports', 'cricket', 'day']):
            return 'University Event'
        return 'Campus Milestone'

    def download_and_cache_image(self, url: str) -> str:
        """Download remote image to Cloudflare R2 (when configured) or local static cache."""
        if not url or url.startswith('/') or 'default-img' in url:
            return url or '/chanakya-college.png'

        try:
            filename = os.path.basename(url.split('?')[0])
            filename = re.sub(r'[^a-zA-Z0-9_\-\.]', '_', filename)
            local_path = os.path.join(PUBLIC_OFFICIAL_NEWS_DIR, filename)

            if r2_storage.is_configured:
                req = urllib.request.Request(url, headers=HEADERS)
                with urllib.request.urlopen(req, timeout=10) as resp:
                    raw_bytes = resp.read()
                    ct = resp.headers.get("Content-Type", "image/jpeg")
                return r2_storage.upload_file(raw_bytes, f"official/news/{filename}", content_type=ct)

            if not os.path.exists(local_path) or os.path.getsize(local_path) < 500:
                req = urllib.request.Request(url, headers=HEADERS)
                with urllib.request.urlopen(req, timeout=10) as resp, open(local_path, 'wb') as f:
                    f.write(resp.read())

            return f"/official/news/{filename}"
        except Exception:
            # Fallback to direct official URL if download fails
            return url

    def sync_official_news(self, per_page: int = 25) -> Dict[str, Any]:
        """Fetch latest verified news from WordPress REST API and sync to repository."""
        self.last_sync_status = "SYNCING"
        added_count = 0
        updated_count = 0

        # WordPress endpoints: latest posts across news & happenings
        url = f"https://chanakyauniversity.edu.in/wp-json/wp/v2/posts?per_page={per_page}&_embed=1"
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=15) as resp:
                posts_raw = json.loads(resp.read().decode('utf-8'))
        except Exception as e:
            print(f"[OfficialNewsSyncService] Failed to fetch official WordPress API: {e}")
            self.last_sync_status = f"ERROR: {str(e)}"
            return {
                "success": False,
                "error": str(e),
                "last_synced_at": self.last_synced_at
            }

        existing_by_url = {
            a.get("source_url"): a for a in db.announcements if a.get("source_url")
        }
        existing_by_id = {
            a.get("id"): a for a in db.announcements if a.get("id")
        }

        new_announcements: List[Dict[str, Any]] = []

        for p in posts_raw:
            raw_title = p.get('title', {}).get('rendered', '')
            title = html.unescape(raw_title).strip()
            link = p.get('link', '').strip()
            date_str = p.get('date', '')[:10]
            wp_id = f"cu-wp-{p.get('id')}"

            # Extract cover media
            cover = ''
            if '_embedded' in p and 'wp:featuredmedia' in p['_embedded']:
                fm = p['_embedded']['wp:featuredmedia']
                if fm and len(fm) > 0 and 'source_url' in fm[0]:
                    cover = fm[0]['source_url']

            raw_content = p.get('content', {}).get('rendered', '')
            inline_imgs = re.findall(r'<img[^>]+src=[\"\']([^\"\']+)[\"\']', raw_content)

            if not cover or 'default-img' in cover:
                if inline_imgs:
                    cover = inline_imgs[0]
                else:
                    cover = '/official/news/sitaram-jindal-hall.png'

            # Cache cover photo locally if remote
            cached_cover = self.download_and_cache_image(cover)

            # Excerpt
            raw_excerpt = p.get('excerpt', {}).get('rendered', '')
            clean_excerpt = re.sub(r'<[^>]+>', '', raw_excerpt).strip()
            clean_excerpt = html.unescape(clean_excerpt)
            if not clean_excerpt and raw_content:
                clean_excerpt = re.sub(r'<[^>]+>', '', raw_content)[:220].strip() + '...'

            # Images array
            images = [{'url': cached_cover, 'caption': title}]
            for extra_img in inline_imgs[1:5]:
                cached_extra = self.download_and_cache_image(extra_img)
                images.append({'url': cached_extra, 'caption': f'Event photo from {title[:40]}...'})

            category = self.categorize_post(title, raw_content)

            announcement_dict = {
                "id": wp_id,
                "university_id": "univ-chanakya-01",
                "title": title,
                "category": category,
                "content": html.unescape(raw_content),
                "excerpt": clean_excerpt,
                "published_date": date_str,
                "source_url": link, # Exact official URL on chanakyauniversity.edu.in
                "cover_image": cached_cover,
                "images": images,
                "author_name": "Office of University Communications",
                "author_role": "Official University Portal",
                "is_featured": False,
                "is_active": True,
                "verification_status": "VERIFIED_OFFICIAL",
                "last_verified_at": datetime.now(timezone.utc).isoformat()
            }

            if link in existing_by_url:
                # Update existing record
                ex = existing_by_url[link]
                ex["title"] = title
                ex["content"] = announcement_dict["content"]
                ex["excerpt"] = clean_excerpt
                ex["published_date"] = date_str
                ex["cover_image"] = cached_cover
                ex["images"] = images
                ex["last_verified_at"] = announcement_dict["last_verified_at"]
                updated_count += 1
            elif wp_id in existing_by_id:
                ex = existing_by_id[wp_id]
                ex["title"] = title
                ex["source_url"] = link
                ex["content"] = announcement_dict["content"]
                ex["excerpt"] = clean_excerpt
                ex["cover_image"] = cached_cover
                ex["last_verified_at"] = announcement_dict["last_verified_at"]
                updated_count += 1
            else:
                new_announcements.append(announcement_dict)
                added_count += 1

        # Prepend new announcements so latest appear first
        if new_announcements:
            db.announcements = new_announcements + db.announcements

        # Keep ticker updated with the 5 latest news stories
        if len(db.announcements) > 0:
            latest_for_ticker = db.announcements[:6]
            ticker_items = []
            for idx, a in enumerate(latest_for_ticker):
                ticker_items.append({
                    "id": f"tick-live-{a['id']}",
                    "text": a['title'],
                    "link_url": a.get('source_url', 'https://chanakyauniversity.edu.in'),
                    "is_active": True,
                    "priority": idx + 1
                })
            db.ticker_announcements = ticker_items

        db.save()

        now_iso = datetime.now(timezone.utc).isoformat()
        self.last_synced_at = now_iso
        self.last_sync_status = "SUCCESS"
        self.total_synced_count = len(db.announcements)
        self.new_items_added = added_count

        print(f"[OfficialNewsSyncService] Sync completed. Added {added_count} new, updated {updated_count}. Total: {self.total_synced_count}")

        return {
            "success": True,
            "added_count": added_count,
            "updated_count": updated_count,
            "total_announcements": self.total_synced_count,
            "last_synced_at": self.last_synced_at,
            "status": self.last_sync_status
        }

    def get_status(self) -> Dict[str, Any]:
        return {
            "last_synced_at": self.last_synced_at or datetime.now(timezone.utc).isoformat(),
            "status": self.last_sync_status,
            "total_count": len(db.announcements),
            "source_endpoint": "https://chanakyauniversity.edu.in/wp-json/wp/v2/posts"
        }

# Global singleton
official_sync = OfficialNewsSyncService()
