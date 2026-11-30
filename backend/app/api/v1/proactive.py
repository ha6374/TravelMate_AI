from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.proactive import ProactiveFeedResponse

router = APIRouter(
    prefix="/proactive",
    tags=["Proactive AI Travel Intelligence"]
)


@router.get("/feed", response_model=ProactiveFeedResponse)
def get_proactive_feed(
    destination: Optional[str] = Query(default=None, max_length=200),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Returns verified proactive alerts only.

    No live traffic, closure, transport-delay or notification
    provider is currently integrated. Therefore, no alerts
    or recommendations are fabricated.
    """
    return ProactiveFeedResponse(
        unread_count=0,
        alerts=[],
        suggested_departure_time=None,
        itinerary_adjustment_suggestion=None,
        daily_insight=(
            "No verified proactive travel alerts are currently available. "
            "Check live weather, transport and destination information "
            "before making travel decisions."
        )
    )
