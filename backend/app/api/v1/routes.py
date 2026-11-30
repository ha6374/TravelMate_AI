from fastapi import APIRouter, Query, HTTPException

from app.schemas.route import RouteComparisonResponse
from app.ai.route_intelligence_service import RouteIntelligenceService

router = APIRouter(prefix="/routes", tags=["Route Intelligence"])


@router.get("/compare", response_model=RouteComparisonResponse)
def compare_routes(
    origin: str = Query(..., min_length=1, max_length=200),
    destination: str = Query(..., min_length=1, max_length=200)
):
    """Return verified route information when a provider is available."""

    try:
        return RouteIntelligenceService.get_route_comparison(
            origin=origin,
            destination=destination
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
