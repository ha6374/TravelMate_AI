from typing import Any, Dict

from fastapi import APIRouter

from app.integrations.health import IntegrationHealthService

router = APIRouter(prefix="/health", tags=["Health & API Configurations"])


@router.get("")
def health_check() -> Dict[str, Any]:
    return IntegrationHealthService.get_status()
