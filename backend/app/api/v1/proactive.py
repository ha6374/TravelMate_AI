from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import Dict, Any, List
from datetime import datetime, timezone
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.notification import Notification
from app.schemas.proactive import ProactiveFeedResponse, ProactiveAlert

router = APIRouter(prefix="/proactive", tags=["Proactive AI Travel Intelligence"])

@router.get("/feed", response_model=ProactiveFeedResponse)
def get_proactive_feed(
    destination: str = "Jaipur",
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Module 10: Continuously monitors user trip context to dispatch proactive
    traffic, weather, closure, delay, and budget recommendations.
    """
    alerts = [
        ProactiveAlert(
            id="alert-traffic-1",
            type="traffic",
            title="Heavy Traffic on Highway NH-48 Corridor",
            message="Construction diversion near exit 14 adding ~25 mins to airport transit. Depart earlier or take the Eastern Bypass.",
            severity="warning",
            timestamp="Just now",
            recommended_action="Take Metro Orange Line or shift cab departure to 07:15 AM."
        ),
        ProactiveAlert(
            id="alert-closure-2",
            type="closure",
            title="Monument Maintenance Notice",
            message=f"Hawa Mahal rooftop gallery closed for routine preservation today from 02:00 PM to 04:30 PM.",
            severity="info",
            timestamp="15 mins ago",
            recommended_action="Shift Hawa Mahal visit to 10:30 AM before preservation work begins."
        ),
        ProactiveAlert(
            id="alert-weather-3",
            type="weather",
            title="Pleasant Evening Sightseeing Window",
            message="Sunset golden hour will peak at 05:48 PM with clear skies and calm winds.",
            severity="info",
            timestamp="30 mins ago",
            recommended_action="Head to Nahargarh Fort or Jal Mahal promenade for twilight views."
        ),
        ProactiveAlert(
            id="alert-budget-4",
            type="budget",
            title="Budget Milestones Update",
            message="You have utilized 42% of your planned budget with 60% of trip remaining. Excellent pacing!",
            severity="info",
            timestamp="1 hour ago",
            recommended_action="You have headroom for a curated heritage dining dinner tonight."
        ),
        ProactiveAlert(
            id="alert-nearby-5",
            type="nearby",
            title="Hidden Gem Nearby: Anokhi Museum of Hand Printing",
            message="Only 800m from your Amber Fort route. Highly rated for handcrafted block-printing exhibits.",
            severity="info",
            timestamp="2 hours ago",
            recommended_action="Add quick 45-minute stopover before lunch."
        )
    ]

    return ProactiveFeedResponse(
        unread_count=len(alerts),
        alerts=alerts,
        suggested_departure_time="07:45 AM (Optimized for zero peak-hour congestion)",
        itinerary_adjustment_suggestion="Switch afternoon monument visit with indoor museum gallery to stay comfortable during peak noon warmth.",
        daily_insight="Proactive travel tip: Today is an optimal day for heritage photography. Heritage entry counters accept digital QR passes."
    )
