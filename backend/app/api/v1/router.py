from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.papers import router as papers_router
from app.api.v1.library import router as library_router
from app.api.v1.posts import router as posts_router
from app.api.v1.search import router as search_router
from app.api.v1.recommendations import router as recommendations_router
from app.api.v1.trends import router as trends_router
from app.api.v1.assistant import router as assistant_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.university import router as university_router
from app.api.v1.storage import router as storage_router

api_v1_router = APIRouter()

api_v1_router.include_router(auth_router)
api_v1_router.include_router(users_router)
api_v1_router.include_router(users_router, prefix="/admin")
api_v1_router.include_router(papers_router)
api_v1_router.include_router(library_router)
api_v1_router.include_router(posts_router)
api_v1_router.include_router(search_router)
api_v1_router.include_router(recommendations_router)
api_v1_router.include_router(trends_router)
api_v1_router.include_router(assistant_router)
api_v1_router.include_router(analytics_router)
api_v1_router.include_router(university_router)
api_v1_router.include_router(storage_router)
