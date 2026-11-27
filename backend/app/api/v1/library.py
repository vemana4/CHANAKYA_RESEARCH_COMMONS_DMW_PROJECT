from fastapi import APIRouter, Depends, HTTPException
from typing import Optional, List
from pydantic import BaseModel
import uuid
from app.infrastructure.database.repository import db
from app.core.permissions import get_current_user, CurrentUser

router = APIRouter(prefix="/library", tags=["Personal Library & Collections"])

class CreateCollectionRequest(BaseModel):
    name: str
    description: Optional[str] = ""
    is_public: Optional[bool] = False

class AddToCollectionRequest(BaseModel):
    paper_id: str

@router.get("")
def get_user_library(user: CurrentUser = Depends(get_current_user)):
    """Retrieve all papers saved by the active user."""
    saved_papers = []
    for k, save in db.saves.items():
        if save.get("user_id") == user.id:
            p_id = save.get("paper_id")
            p = db.papers.get(p_id)
            if p:
                saved_papers.append({
                    **p,
                    "saved_at": save.get("saved_at")
                })
    return {
        "total_saved": len(saved_papers),
        "papers": saved_papers
    }

@router.get("/collections")
def list_collections(user: CurrentUser = Depends(get_current_user)):
    user_cols = [c for c in db.collections.values() if c.get("owner_id") == user.id]
    if not user_cols:
        # Default collection if none exist
        default_col = {
            "id": f"col-def-{user.id[-5:]}",
            "name": "General Literature Review",
            "description": "Primary workspace for relevant preprints and saved papers.",
            "owner_id": user.id,
            "papers_count": len([s for s in db.saves.values() if s.get("user_id") == user.id]),
            "is_public": False
        }
        db.collections[default_col["id"]] = default_col
        user_cols = [default_col]
        db.save()
    return user_cols

@router.post("/collections")
def create_collection(req: CreateCollectionRequest, user: CurrentUser = Depends(get_current_user)):
    col_id = f"col-{uuid.uuid4().hex[:8]}"
    new_col = {
        "id": col_id,
        "name": req.name,
        "description": req.description,
        "owner_id": user.id,
        "is_public": req.is_public,
        "papers_count": 0,
        "papers": []
    }
    db.collections[col_id] = new_col
    db.save()
    return new_col


class UpdateNotesRequest(BaseModel):
    notes: str


@router.post("/collections/{col_id}/papers")
def add_paper_to_collection(col_id: str, req: AddToCollectionRequest, user: CurrentUser = Depends(get_current_user)):
    col = db.collections.get(col_id)
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")
    if col.get("owner_id") != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Unauthorized collection modification")
    if req.paper_id not in db.papers:
        raise HTTPException(status_code=404, detail="Paper not found")

    paper_list = col.setdefault("papers", [])
    if req.paper_id not in paper_list:
        paper_list.append(req.paper_id)
        col["papers_count"] = len(paper_list)
        db.save()
    return {"status": "added", "collection": col}


@router.delete("/collections/{col_id}/papers/{paper_id}")
def remove_paper_from_collection(col_id: str, paper_id: str, user: CurrentUser = Depends(get_current_user)):
    col = db.collections.get(col_id)
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")
    if col.get("owner_id") != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Unauthorized collection modification")
    paper_list = col.setdefault("papers", [])
    if paper_id in paper_list:
        paper_list.remove(paper_id)
        col["papers_count"] = len(paper_list)
        db.save()
    return {"status": "removed", "collection": col}


@router.patch("/papers/{paper_id}/notes")
def update_paper_notes(paper_id: str, req: UpdateNotesRequest, user: CurrentUser = Depends(get_current_user)):
    if paper_id not in db.papers:
        raise HTTPException(status_code=404, detail="Paper not found")
    save_key = f"{user.id}_{paper_id}"
    save_rec = db.saves.setdefault(save_key, {"user_id": user.id, "paper_id": paper_id})
    save_rec["notes"] = req.notes
    db.save()
    return {"status": "saved", "paper_id": paper_id, "notes": req.notes}
