from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class TransportOption(BaseModel):
    mode: str  # "flight", "train", "bus", "taxi", "public_transport", "drive"
    provider: str
    route_name: str
    departure_time: str
    arrival_time: str
    duration_str: str
    duration_minutes: int
    fare_estimated: float
    fare_currency: str = "INR"
    distance_km: float
    frequency: str
    toll_estimate: float = 0.0
    carbon_kg: float = 0.0
    booking_reference_url: Optional[str] = None
    highlights: List[str] = []

class MultiModalLeg(BaseModel):
    step_number: int
    mode: str  # "taxi", "metro", "train", "walk"
    from_point: str
    to_point: str
    duration_minutes: int
    fare: float
    instructions: str

class MultiModalRoute(BaseModel):
    title: str
    total_duration_minutes: int
    total_fare: float
    legs: List[MultiModalLeg]
    recommended_reason: str

class RouteComparisonResponse(BaseModel):
    origin: str
    destination: str
    origin_coords: Optional[Dict[str, float]] = None
    destination_coords: Optional[Dict[str, float]] = None
    distance_km: float
    options: List[TransportOption]
    multi_modal_routes: List[MultiModalRoute]
    fastest_option: str
    cheapest_option: str
    recommended_option: str
    toll_total_estimate: float
    ai_route_advice: str
