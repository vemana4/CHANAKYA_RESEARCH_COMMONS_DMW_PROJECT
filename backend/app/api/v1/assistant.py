from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional
from app.infrastructure.database.repository import db
from app.core.permissions import get_current_user, CurrentUser
from rag.research_assistant import ResearchAssistantRAG

router = APIRouter(prefix="/assistant", tags=["F8 Research Assistant RAG"])

rag_engine = ResearchAssistantRAG(db)

class ChatRequest(BaseModel):
    question: str
    conversation_id: Optional[str] = None
    preferred_provider: Optional[str] = None
    preferred_model: Optional[str] = None

@router.get("/status")
def assistant_status():
    return rag_engine.get_status()

@router.post("/chat")
def ask_assistant(req: ChatRequest, user: CurrentUser = Depends(get_current_user)):
    return rag_engine.answer_question(
        req.question,
        req.conversation_id,
        preferred_provider=req.preferred_provider,
        preferred_model=req.preferred_model,
    )

@router.get("/conversations/{conv_id}")
def get_conversation_history(conv_id: str, user: CurrentUser = Depends(get_current_user)):
    return {
        "conversation_id": conv_id,
        "messages": db.assistant_conversations.get(conv_id, [])
    }
