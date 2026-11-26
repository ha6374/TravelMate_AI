from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


class PhotoJournalCreate(BaseModel):
    trip_id: Optional[int] = None
    caption: str = Field(..., min_length=1)
    image_url: str = Field(..., min_length=1)
    location_name: Optional[str] = None
    date_taken: Optional[str] = None
    tags: List[str] = []


class PhotoJournalResponse(BaseModel):
    id: int
    user_id: int
    trip_id: Optional[int] = None
    caption: str
    image_url: str
    location_name: Optional[str] = None
    date_taken: Optional[str] = None
    tags: List[str] = []
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class ReviewCreate(BaseModel):
    destination_id: Optional[int] = None
    place_name: str = Field(..., min_length=1)
    rating: float = Field(..., ge=1.0, le=5.0)
    comment: Optional[str] = None
    photos: List[str] = []


class ReviewResponse(BaseModel):
    id: int
    user_id: int
    destination_id: Optional[int] = None
    place_name: str
    rating: float
    comment: Optional[str] = None
    photos: List[str] = []
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class VisitedPlaceSummary(BaseModel):
    name: str
    category: str
    visit_date: str
    rating_given: Optional[float] = None
    highlights: str


class PostTripSummaryResponse(BaseModel):
    trip_id: int
    title: str
    destination: str
    dates: str
    total_spent: float
    budget_adherence_percent: float
    places_visited: List[VisitedPlaceSummary]
    ai_travelogue: str
    photo_count: int
    reviews_count: int
    future_trip_recommendations: List[Dict[str, Any]]
