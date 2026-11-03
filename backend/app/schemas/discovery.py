from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class NearbySearchRequest(BaseModel):
    latitude: float
    longitude: float
    category: str = "tourist_attraction"  # tourist_attraction, hotel, restaurant, veg_restaurant, hospital, police, atm, gas_station, shopping_mall, activity
    radius_meters: int = 5000
    min_rating: Optional[float] = 0.0
    price_level: Optional[int] = None  # 1 to 4
    open_now: Optional[bool] = False
    keyword: Optional[str] = None

class PlaceItem(BaseModel):
    id: str
    name: str
    category: str
    address: str
    latitude: float
    longitude: float
    rating: float = 4.2
    user_ratings_total: int = 150
    price_level: Optional[int] = 2
    is_open: bool = True
    photos: List[str] = []
    phone: Optional[str] = None
    website: Optional[str] = None
    distance_km: float = 1.2
    is_vegetarian: bool = False
    source: str = "google_places_or_curated"

class DiscoveryResponse(BaseModel):
    category: str
    total_count: int
    places: List[PlaceItem]
    center_lat: float
    center_lng: float
    provider: str = "google_places_hybrid"
