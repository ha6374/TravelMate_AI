from typing import Optional, List

from pydantic import BaseModel, Field


class NearbySearchRequest(BaseModel):
    latitude: float
    longitude: float
    category: str = "tourist_attraction"
    radius_meters: int = 5000
    min_rating: float = 0.0
    price_level: Optional[int] = None
    open_now: bool = False
    keyword: Optional[str] = None


class PlaceItem(BaseModel):
    id: Optional[str] = None
    name: str
    category: str
    address: Optional[str] = None

    latitude: Optional[float] = None
    longitude: Optional[float] = None

    rating: Optional[float] = None
    user_ratings_total: Optional[int] = None
    price_level: Optional[int] = None

    is_open: Optional[bool] = None
    photos: List[str] = Field(default_factory=list)

    phone: Optional[str] = None
    website: Optional[str] = None

    distance_km: Optional[float] = None
    is_vegetarian: Optional[bool] = None

    source: Optional[str] = None


class DiscoveryResponse(BaseModel):
    category: str
    total_count: int
    places: List[PlaceItem]

    center_lat: float
    center_lng: float

    provider: str = "unavailable"
