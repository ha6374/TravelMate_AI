from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class ProactiveAlert(BaseModel):
    id: str
    type: str  # traffic, weather, closure, delay, itinerary, budget, nearby, departure, insight
    title: str
    message: str
    severity: str  # info, warning, high
    timestamp: str
    recommended_action: Optional[str] = None
    data: Optional[Dict[str, Any]] = {}

class ProactiveFeedResponse(BaseModel):
    unread_count: int
    alerts: List[ProactiveAlert]
    suggested_departure_time: Optional[str] = None
    itinerary_adjustment_suggestion: Optional[str] = None
    daily_insight: str
