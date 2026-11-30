from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import Optional, List, Dict, Any
from datetime import datetime


class PhotoJournalCreate(BaseModel):
    trip_id: Optional[int] = None
    caption: str = Field(..., min_length=1)
    image_url: str = Field(..., min_length=1)
    location_name: Optional[str] = None
    date_taken: Optional[str] = None
    tags: List[str] = Field(default_factory=list)

    @field_validator("caption", "image_url")
    @classmethod
    def validate_required_text(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank.")
        return value

    @field_validator("location_name")
    @classmethod
    def validate_location(cls, value):
        return value.strip() or None if value is not None else None

    @field_validator("tags")
    @classmethod
    def validate_tags(cls, value):
        return [tag.strip() for tag in value if tag.strip()]


class PhotoJournalResponse(BaseModel):
    id: int
    user_id: int
    trip_id: Optional[int] = None
    caption: str
    image_url: str
    location_name: Optional[str] = None
    date_taken: Optional[str] = None
    tags: List[str] = Field(default_factory=list)
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class ReviewCreate(BaseModel):
    destination_id: Optional[int] = None
    place_name: str = Field(..., min_length=1)
    rating: float = Field(..., ge=1.0, le=5.0, allow_inf_nan=False)
    comment: Optional[str] = None
    photos: List[str] = Field(default_factory=list)

    @field_validator("place_name")
    @classmethod
    def validate_place_name(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("Place name cannot be blank.")
        return value

    @field_validator("comment")
    @classmethod
    def validate_comment(cls, value):
        return value.strip() or None if value is not None else None

    @field_validator("photos")
    @classmethod
    def validate_photos(cls, value):
        return [photo.strip() for photo in value if photo.strip()]


class ReviewResponse(BaseModel):
    id: int
    user_id: int
    destination_id: Optional[int] = None
    place_name: str
    rating: float
    comment: Optional[str] = None
    photos: List[str] = Field(default_factory=list)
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
    budget_currency: str
    total_spent: float
    excluded_currency_expense_count: int = 0
    budget_adherence_percent: Optional[float] = None
    places_visited: List[VisitedPlaceSummary]
    ai_travelogue: str
    photo_count: int
    reviews_count: int
    future_trip_recommendations: List[Dict[str, Any]]
