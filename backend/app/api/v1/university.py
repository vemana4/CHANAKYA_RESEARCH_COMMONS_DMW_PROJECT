"""Official Chanakya University Institutional Data Router.
Serves 100% authentic, verified university metadata, constituent schools, departments,
programmes, research centres, and faculty directory with provenance links.
"""

from fastapi import APIRouter, Query, HTTPException, Depends, UploadFile, File, Form
from typing import Any, Dict, List, Optional
from pydantic import BaseModel
from datetime import datetime, timezone, date
import uuid
from app.infrastructure.database.repository import db
from app.infrastructure.storage.r2_storage import r2_storage
from app.core.permissions import get_current_user, require_role, CurrentUser

router = APIRouter(prefix="/university", tags=["University"])

class CreateAnnouncementRequest(BaseModel):
    title: str
    category: str = "Campus Milestone"
    content: str
    excerpt: Optional[str] = None
    published_date: Optional[str] = None
    source_url: Optional[str] = "https://chanakyauniversity.edu.in/happenings-at-chanakya-university/"
    cover_image: Optional[str] = None
    images: Optional[List[Dict[str, Any]]] = []
    is_featured: Optional[bool] = False
    is_active: Optional[bool] = True

class UpdateAnnouncementRequest(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    content: Optional[str] = None
    excerpt: Optional[str] = None
    published_date: Optional[str] = None
    source_url: Optional[str] = None
    cover_image: Optional[str] = None
    images: Optional[List[Dict[str, Any]]] = None
    is_featured: Optional[bool] = None
    is_active: Optional[bool] = None

@router.get("/info")
def get_university_info() -> Dict[str, Any]:
    """Retrieve verified official university metadata, leadership, and contact coordinates."""
    if not db.university:
        return {
            "name": "Chanakya University",
            "established": 2022,
            "statutory_act": "The Chanakya University Act, 2021 (Karnataka Act No. 37 of 2021)",
            "website": "https://chanakyauniversity.edu.in",
            "campus": {
                "name": "Global Campus",
                "address": "NH-648, Brigade Orchards Spine Rd, Devanahalli, Haraluru, Karnataka 562110",
                "city": "Bengaluru",
                "state": "Karnataka",
                "country": "India",
                "postal_code": "562110"
            },
            "contacts": {
                "general_phone": "+91 8550 8550 92",
                "office_phone": "+91 80 3123 3107",
                "general_email": "info@chanakyauniversity.edu.in",
                "admissions_email": "admissions@chanakyauniversity.edu.in"
            },
            "verification_status": "VERIFIED_OFFICIAL",
            "source_url": "https://chanakyauniversity.edu.in/about-us/"
        }
    return db.university

@router.get("/schools")
def list_schools() -> List[Dict[str, Any]]:
    """List all 6 official constituent academic schools of Chanakya University."""
    return db.schools if isinstance(db.schools, list) else list(db.schools.values())

@router.get("/schools/{school_id}")
def get_school_details(school_id: str) -> Dict[str, Any]:
    """Retrieve detailed information about a specific constituent school."""
    schools = db.schools if isinstance(db.schools, list) else list(db.schools.values())
    for s in schools:
        if s.get("id") == school_id:
            return s
    raise HTTPException(status_code=404, detail="School not found in official university records")

@router.get("/departments")
def list_departments(school_id: Optional[str] = Query(None, description="Filter by school ID")) -> List[Dict[str, Any]]:
    """List all official academic departments, optionally filtered by school."""
    departments = db.departments if isinstance(db.departments, list) else list(db.departments.values())
    if school_id:
        departments = [d for d in departments if d.get("school_id") == school_id]
    return departments

@router.get("/programmes")
def list_programmes(
    school_id: Optional[str] = Query(None, description="Filter by school ID"),
    level: Optional[str] = Query(None, description="Filter by level: UG, PG, or Doctoral")
) -> List[Dict[str, Any]]:
    """List official degree programmes offered across constituent schools."""
    programmes = db.programmes if isinstance(db.programmes, list) else list(db.programmes.values())
    if school_id:
        programmes = [p for p in programmes if p.get("school_id") == school_id]
    if level:
        programmes = [p for p in programmes if p.get("level", "").lower() == level.lower()]
    return programmes

@router.get("/centres")
def list_research_centres() -> List[Dict[str, Any]]:
    """List official research centres, specialized laboratories, and endowed chairs."""
    return db.centres

@router.get("/faculty-directory")
def get_faculty_directory(
    school_id: Optional[str] = Query(None, description="Filter by school ID"),
    search: Optional[str] = Query(None, description="Search by name, designation, or research area")
) -> List[Dict[str, Any]]:
    """List verified university faculty profiles with academic qualifications, designations, and research areas."""
    faculty = db.faculty_profiles if isinstance(db.faculty_profiles, list) else list(db.faculty_profiles.values())
    if school_id:
        faculty = [f for f in faculty if f.get("school_id") == school_id]
    if search:
        s = search.lower()
        faculty = [
            f for f in faculty 
            if s in f.get("full_name", "").lower() 
            or s in f.get("designation", "").lower()
            or any(s in area.lower() for area in f.get("research_areas", []))
        ]
    return faculty

@router.get("/announcements")
def list_announcements(
    category: Optional[str] = Query(None, description="Filter by news category"),
    featured_only: bool = Query(False, description="Filter only featured items")
) -> List[Dict[str, Any]]:
    """List verified university administrative and research announcements."""
    items = list(db.announcements)
    if category and category.lower() != "all":
        items = [a for a in items if a.get("category", "").lower() == category.lower()]
    if featured_only:
        items = [a for a in items if a.get("is_featured")]
    # Sort by published_date descending
    items.sort(key=lambda x: str(x.get("published_date", "")), reverse=True)
    return items

@router.get("/announcements/{announcement_id}")
def get_announcement(announcement_id: str) -> Dict[str, Any]:
    """Retrieve details for a single university announcement or news story."""
    for a in db.announcements:
        if a.get("id") == announcement_id:
            return a
    raise HTTPException(status_code=404, detail="University announcement not found")

@router.post("/announcements/upload-photo")
async def upload_announcement_photo(
    file: UploadFile = File(...),
    caption: Optional[str] = Form(None),
    admin: CurrentUser = Depends(require_role(["admin"]))
) -> Dict[str, Any]:
    """Upload university news photo to Cloudflare R2 / storage."""
    allowed_types = ["image/jpeg", "image/png", "image/webp", "image/gif"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported image type: {file.content_type}. Allowed: JPG, PNG, WebP, GIF."
        )

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image file exceeds maximum 10MB limit.")

    try:
        meta = r2_storage.upload_image(content, file.filename or "news_photo.jpg", content_type=file.content_type)
        if caption:
            meta["caption"] = caption
        return meta
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/announcements")
def create_announcement(
    req: CreateAnnouncementRequest,
    admin: CurrentUser = Depends(require_role(["admin"]))
) -> Dict[str, Any]:
    """Admin endpoint to publish university news and announcements with photos."""
    ann_id = f"ann-{uuid.uuid4().hex[:8]}"
    now_iso = datetime.now(timezone.utc).isoformat()
    pub_date = req.published_date or str(date.today())

    # Auto-generate excerpt if not provided
    excerpt = req.excerpt
    if not excerpt:
        words = req.content.split()
        excerpt = " ".join(words[:28]) + ("..." if len(words) > 28 else "")

    new_item = {
        "id": ann_id,
        "university_id": "univ-chanakya-01",
        "title": req.title,
        "category": req.category or "Campus Milestone",
        "content": req.content,
        "excerpt": excerpt,
        "published_date": pub_date,
        "source_url": req.source_url or "https://chanakyauniversity.edu.in/happenings-at-chanakya-university/",
        "cover_image": req.cover_image or (req.images[0].get("url") if req.images and len(req.images) > 0 else "/chanakya-college.png"),
        "images": req.images or [],
        "author_name": admin.name or "Office of University Communications",
        "author_role": "Institutional Administrator",
        "is_featured": req.is_featured or False,
        "is_active": req.is_active if req.is_active is not None else True,
        "verification_status": "VERIFIED_OFFICIAL",
        "last_verified_at": now_iso,
        "created_at": now_iso
    }

    db.announcements.insert(0, new_item)
    db.save()

    # Sync to Supabase announcements table
    db.mutate_supabase("announcements", {
        "id": ann_id,
        "university_id": "univ-chanakya-01",
        "title": req.title,
        "category": req.category,
        "content": req.content,
        "published_date": pub_date,
        "source_url": req.source_url or "https://chanakyauniversity.edu.in",
        "is_active": True,
        "verification_status": "VERIFIED_OFFICIAL"
    })

    # Record structured audit event
    db.audit_log.append({
        "id": f"aud-{uuid.uuid4().hex[:8]}",
        "event_type": "ADMIN_POST_NEWS",
        "admin_id": admin.id,
        "details": {
            "announcement_id": ann_id,
            "title": req.title,
            "category": req.category,
            "image_count": len(req.images or [])
        },
        "timestamp": now_iso
    })

    return new_item

@router.put("/announcements/{announcement_id}")
def update_announcement(
    announcement_id: str,
    req: UpdateAnnouncementRequest,
    admin: CurrentUser = Depends(require_role(["admin"]))
) -> Dict[str, Any]:
    """Admin endpoint to update an existing university announcement."""
    found = None
    for a in db.announcements:
        if a.get("id") == announcement_id:
            found = a
            break

    if not found:
        raise HTTPException(status_code=404, detail="Announcement not found")

    if req.title is not None:
        found["title"] = req.title
    if req.category is not None:
        found["category"] = req.category
    if req.content is not None:
        found["content"] = req.content
        if req.excerpt is None:
            words = req.content.split()
            found["excerpt"] = " ".join(words[:28]) + ("..." if len(words) > 28 else "")
    if req.excerpt is not None:
        found["excerpt"] = req.excerpt
    if req.published_date is not None:
        found["published_date"] = req.published_date
    if req.source_url is not None:
        found["source_url"] = req.source_url
    if req.cover_image is not None:
        found["cover_image"] = req.cover_image
    if req.images is not None:
        found["images"] = req.images
    if req.is_featured is not None:
        found["is_featured"] = req.is_featured
    if req.is_active is not None:
        found["is_active"] = req.is_active

    found["last_verified_at"] = datetime.now(timezone.utc).isoformat()
    db.save()

    # Sync to Supabase
    db.mutate_supabase("announcements", {
        "id": announcement_id,
        "title": found["title"],
        "category": found["category"],
        "content": found["content"],
        "published_date": found["published_date"],
        "source_url": found["source_url"],
        "is_active": found["is_active"]
    })

    db.audit_log.append({
        "id": f"aud-{uuid.uuid4().hex[:8]}",
        "event_type": "ADMIN_UPDATE_NEWS",
        "admin_id": admin.id,
        "details": {"announcement_id": announcement_id, "title": found["title"]},
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

    return found

@router.delete("/announcements/{announcement_id}")
def delete_announcement(
    announcement_id: str,
    admin: CurrentUser = Depends(require_role(["admin"]))
) -> Dict[str, Any]:
    """Admin endpoint to permanently delete a university announcement."""
    target_idx = None
    target_item = None
    for idx, a in enumerate(db.announcements):
        if a.get("id") == announcement_id:
            target_idx = idx
            target_item = a
            break

    if target_idx is None:
        raise HTTPException(status_code=404, detail="Announcement not found")

    # Clean up associated images from storage if stored locally/R2
    if target_item and "images" in target_item:
        for img in target_item.get("images", []):
            url = img.get("url") if isinstance(img, dict) else str(img)
            if url and ("storage" in url or "uploads" in url):
                r2_storage.delete_file(url)

    deleted = db.announcements.pop(target_idx)
    db.save()

    # Sync deletion to Supabase
    db.delete_supabase("announcements", {"id": f"eq.{announcement_id}"})

    db.audit_log.append({
        "id": f"aud-{uuid.uuid4().hex[:8]}",
        "event_type": "ADMIN_DELETE_NEWS",
        "admin_id": admin.id,
        "details": {"announcement_id": announcement_id, "title": deleted.get("title")},
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

    return {
        "status": "success",
        "message": f"Announcement '{announcement_id}' permanently deleted.",
        "deleted_id": announcement_id
    }

# --- Carousel Slides & Main Page Banners Management ---

class CarouselSlideRequest(BaseModel):
    title: str
    subtitle: Optional[str] = ""
    tagline: Optional[str] = ""
    badge_text: Optional[str] = None
    cta_text: Optional[str] = "Know more >"
    cta_url: Optional[str] = "#"
    bg_gradient: Optional[str] = "from-amber-950 via-stone-900 to-amber-950"
    bg_image: Optional[str] = "/chanakya-college.png"
    cover_image: Optional[str] = None
    theme_color: Optional[str] = "gold"
    order: Optional[int] = 1
    is_active: Optional[bool] = True

@router.get("/carousel-slides")
def list_carousel_slides() -> List[Dict[str, Any]]:
    """List all hero carousel slides on the main landing page."""
    slides = list(db.carousel_slides)
    slides.sort(key=lambda s: s.get("order", 99))
    return slides

@router.post("/carousel-slides")
def create_carousel_slide(
    req: CarouselSlideRequest,
    admin: CurrentUser = Depends(require_role(["admin"]))
) -> Dict[str, Any]:
    """Admin endpoint to create a new hero carousel banner slide."""
    slide_id = f"slide-{uuid.uuid4().hex[:8]}"
    new_slide = {
        "id": slide_id,
        "title": req.title,
        "subtitle": req.subtitle or "",
        "tagline": req.tagline or "",
        "badge_text": req.badge_text,
        "cta_text": req.cta_text or "Know more >",
        "cta_url": req.cta_url or "#",
        "bg_gradient": req.bg_gradient or "from-amber-950 via-stone-900 to-amber-950",
        "bg_image": req.bg_image or "/chanakya-college.png",
        "cover_image": req.cover_image or req.bg_image or "/chanakya-college.png",
        "theme_color": req.theme_color or "gold",
        "order": req.order or (len(db.carousel_slides) + 1),
        "is_active": req.is_active if req.is_active is not None else True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    db.carousel_slides.append(new_slide)
    db.save()

    db.audit_log.append({
        "id": f"aud-{uuid.uuid4().hex[:8]}",
        "event_type": "ADMIN_CREATE_CAROUSEL_SLIDE",
        "admin_id": admin.id,
        "details": {"slide_id": slide_id, "title": req.title},
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
    return new_slide

@router.put("/carousel-slides/{slide_id}")
def update_carousel_slide(
    slide_id: str,
    req: CarouselSlideRequest,
    admin: CurrentUser = Depends(require_role(["admin"]))
) -> Dict[str, Any]:
    """Admin endpoint to update an existing hero carousel banner slide."""
    found = None
    for s in db.carousel_slides:
        if s.get("id") == slide_id:
            found = s
            break
    if not found:
        raise HTTPException(status_code=404, detail="Carousel slide not found")

    found["title"] = req.title
    found["subtitle"] = req.subtitle or ""
    found["tagline"] = req.tagline or ""
    found["badge_text"] = req.badge_text
    found["cta_text"] = req.cta_text or "Know more >"
    found["cta_url"] = req.cta_url or "#"
    found["bg_gradient"] = req.bg_gradient or found.get("bg_gradient", "")
    found["bg_image"] = req.bg_image or found.get("bg_image", "")
    found["cover_image"] = req.cover_image or found.get("cover_image", "")
    found["theme_color"] = req.theme_color or found.get("theme_color", "gold")
    if req.order is not None:
        found["order"] = req.order
    if req.is_active is not None:
        found["is_active"] = req.is_active

    db.save()
    return found

@router.delete("/carousel-slides/{slide_id}")
def delete_carousel_slide(
    slide_id: str,
    admin: CurrentUser = Depends(require_role(["admin"]))
) -> Dict[str, Any]:
    """Admin endpoint to delete a hero carousel banner slide."""
    idx = next((i for i, s in enumerate(db.carousel_slides) if s.get("id") == slide_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail="Carousel slide not found")

    deleted = db.carousel_slides.pop(idx)
    db.save()
    return {"status": "success", "deleted_slide_id": slide_id, "title": deleted.get("title")}

# --- Scrolling Announcements Ticker Management ---

class TickerAnnouncementRequest(BaseModel):
    text: str
    link_url: Optional[str] = None
    is_active: Optional[bool] = True
    priority: Optional[int] = 1

@router.get("/ticker")
def list_ticker_announcements() -> List[Dict[str, Any]]:
    """List scrolling marquee ticker announcements for main page banner."""
    items = list(db.ticker_announcements)
    items.sort(key=lambda t: t.get("priority", 99))
    return items

@router.post("/ticker")
def create_ticker_announcement(
    req: TickerAnnouncementRequest,
    admin: CurrentUser = Depends(require_role(["admin"]))
) -> Dict[str, Any]:
    """Admin endpoint to publish a new scrolling ticker headline."""
    tick_id = f"tick-{uuid.uuid4().hex[:8]}"
    new_item = {
        "id": tick_id,
        "text": req.text,
        "link_url": req.link_url or "#",
        "is_active": req.is_active if req.is_active is not None else True,
        "priority": req.priority or (len(db.ticker_announcements) + 1),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    db.ticker_announcements.append(new_item)
    db.save()

    db.audit_log.append({
        "id": f"aud-{uuid.uuid4().hex[:8]}",
        "event_type": "ADMIN_CREATE_TICKER",
        "admin_id": admin.id,
        "details": {"tick_id": tick_id, "text": req.text},
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
    return new_item

@router.put("/ticker/{ticker_id}")
def update_ticker_announcement(
    ticker_id: str,
    req: TickerAnnouncementRequest,
    admin: CurrentUser = Depends(require_role(["admin"]))
) -> Dict[str, Any]:
    """Admin endpoint to update a scrolling ticker headline."""
    found = None
    for t in db.ticker_announcements:
        if t.get("id") == ticker_id:
            found = t
            break
    if not found:
        raise HTTPException(status_code=404, detail="Ticker item not found")

    found["text"] = req.text
    if req.link_url is not None:
        found["link_url"] = req.link_url
    if req.is_active is not None:
        found["is_active"] = req.is_active
    if req.priority is not None:
        found["priority"] = req.priority

    db.save()
    return found

@router.delete("/ticker/{ticker_id}")
def delete_ticker_announcement(
    ticker_id: str,
    admin: CurrentUser = Depends(require_role(["admin"]))
) -> Dict[str, Any]:
    """Admin endpoint to remove a scrolling ticker headline."""
    idx = next((i for i, t in enumerate(db.ticker_announcements) if t.get("id") == ticker_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail="Ticker item not found")

    deleted = db.ticker_announcements.pop(idx)
    db.save()
    return {"status": "success", "deleted_ticker_id": ticker_id, "text": deleted.get("text")}

@router.post("/sync-official-news")
def trigger_sync_official_news() -> Dict[str, Any]:
    """Sync latest verified news from Chanakya University official WordPress portal."""
    from app.services.official_sync_service import official_sync
    result = official_sync.sync_official_news()
    return result

@router.get("/sync-status")
def get_official_news_sync_status() -> Dict[str, Any]:
    """Get the latest synchronization status and stats with the official university portal."""
    from app.services.official_sync_service import official_sync
    return official_sync.get_status()

