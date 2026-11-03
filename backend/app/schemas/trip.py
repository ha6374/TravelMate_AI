from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class ActivityBase(BaseModel):
    title: str
    description: Optional[str] = None
    time_slot: Optional[str] = "Morning"
    location_name: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    estimated_cost: Optional[float] = 0.0
    booking_status: Optional[str] = "not_booked"
    category: Optional[str] = "sightseeing"
    duration_hours: Optional[float] = 1.5

class ActivityCreate(ActivityBase):
    trip_day_id: int

class ActivityUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    time_slot: Optional[str] = None
    location_name: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    estimated_cost: Optional[float] = None
    booking_status: Optional[str] = None
    category: Optional[str] = None
    duration_hours: Optional[float] = None

class ActivityResponse(ActivityBase):
    id: int
    trip_day_id: int

    class Config:
        from_attributes = True

class TripDayBase(BaseModel):
    day_number: int
    date: Optional[str] = None
    theme: Optional[str] = None
    summary: Optional[str] = None

class TripDayResponse(TripDayBase):
    id: int
    trip_id: int
    activities: List[ActivityResponse] = []

    class Config:
        from_attributes = True

class TripPlanGenerateRequest(BaseModel):
    destination: str
    start_date: str
    end_date: str
    budget: float = 20000.0
    budget_currency: str = "INR"
    party_type: str = "solo"  # solo, group, family, couple
    group_size: int = 1
    interests: List[str] = ["sightseeing", "food", "culture"]
    dietary: Optional[str] = "any"
    pace: Optional[str] = "moderate"
    notes: Optional[str] = None

class TripModifyRequest(BaseModel):
    instruction: str  # e.g., "Add more vegetarian food stops", "Make day 2 more relaxing", "Reduce budget by 20%"

class TripCreate(BaseModel):
    title: str
    destination: str
    start_date: str
    end_date: str
    total_budget: float = 0.0
    budget_currency: str = "INR"
    party_type: str = "solo"
    group_size: int = 1
    notes: Optional[str] = None
    cover_image_url: Optional[str] = None

class TripUpdate(BaseModel):
    title: Optional[str] = None
    destination: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    total_budget: Optional[float] = None
    budget_currency: Optional[str] = None
    party_type: Optional[str] = None
    group_size: Optional[int] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    cover_image_url: Optional[str] = None

class TripResponse(BaseModel):
    id: int
    user_id: int
    title: str
    destination: str
    start_date: str
    end_date: str
    total_budget: float
    budget_currency: str
    party_type: str
    group_size: int
    notes: Optional[str] = None
    status: str
    cover_image_url: Optional[str] = None
    ai_generated: Optional[Dict[str, Any]] = None
    created_at: datetime
    days: List[TripDayResponse] = []

    class Config:
        from_attributes = True
