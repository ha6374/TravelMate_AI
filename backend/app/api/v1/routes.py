from fastapi import APIRouter, Query
from app.schemas.route import RouteComparisonResponse
from app.ai.route_intelligence_service import RouteIntelligenceService

router = APIRouter(prefix="/routes", tags=["Route Intelligence"])

@router.get("/compare", response_model=RouteComparisonResponse)
def compare_routes(
    origin: str = Query("Delhi", description="Starting city or point"),
    destination: str = Query("Jaipur", description="Destination city or point")
):
    """
    Module 6: Comprehensive travel intelligence comparing Flights, Trains (IRCTC),
    Buses, Cabs, and Public Transit, with realistic fares, travel times,
    multi-modal connection legs, and toll calculations.
    """
    return RouteIntelligenceService.get_route_comparison(origin, destination)
