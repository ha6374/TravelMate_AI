from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional, Dict, Any
from app.integrations.health import IntegrationHealthService
from app.core.config import settings
from app.core.deps import get_current_admin_user
from app.models.user import User
from app.ai.gemini_client import gemini_client

router = APIRouter(prefix="/health", tags=["Health & API Configurations"])


class APIKeysUpdate(BaseModel):
    google_maps_api_key: Optional[str] = None
    gemini_api_key: Optional[str] = None


@router.get("")
def health_check() -> Dict[str, Any]:
    return IntegrationHealthService.get_status()


@router.post("/update-keys")
def update_api_keys(
    payload: APIKeysUpdate,
    admin_user: User = Depends(get_current_admin_user),
) -> Dict[str, Any]:
    """
    Allows authorized admin users to dynamically configure or update
    Google Maps API key and Google Gemini API key at runtime.
    """
    if payload.google_maps_api_key is not None:
        settings.GOOGLE_MAPS_API_KEY = payload.google_maps_api_key.strip()

    if payload.gemini_api_key is not None:
        key = payload.gemini_api_key.strip()
        settings.GEMINI_API_KEY = key
        gemini_client.update_api_key(key)

    return {
        "message": "API keys updated successfully",
        "google_maps_configured": bool(settings.GOOGLE_MAPS_API_KEY),
        "gemini_ai_configured": bool(settings.GEMINI_API_KEY)
    }
