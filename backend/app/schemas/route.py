from pydantic import BaseModel, Field
from typing import Optional, List, Dict


class TransportOption(BaseModel):
    mode: str
    provider: str
    route_name: str
    departure_time: Optional[str] = None
    arrival_time: Optional[str] = None
    duration_str: Optional[str] = None
    duration_minutes: Optional[int] = None
    fare_estimated: Optional[float] = None
    fare_currency: Optional[str] = None
    distance_km: Optional[float] = None
    frequency: Optional[str] = None
    toll_estimate: Optional[float] = None
    carbon_kg: Optional[float] = None
    booking_reference_url: Optional[str] = None
    highlights: List[str] = Field(default_factory=list)


class MultiModalLeg(BaseModel):
    step_number: int
    mode: str
    from_point: str
    to_point: str
    duration_minutes: Optional[int] = None
    fare: Optional[float] = None
    instructions: Optional[str] = None


class MultiModalRoute(BaseModel):
    title: str
    total_duration_minutes: Optional[int] = None
    total_fare: Optional[float] = None
    legs: List[MultiModalLeg] = Field(default_factory=list)
    recommended_reason: Optional[str] = None


class RouteComparisonResponse(BaseModel):
    origin: str
    destination: str
    origin_coords: Optional[Dict[str, float]] = None
    destination_coords: Optional[Dict[str, float]] = None
    distance_km: Optional[float] = None
    options: List[TransportOption] = Field(default_factory=list)
    multi_modal_routes: List[MultiModalRoute] = Field(default_factory=list)
    fastest_option: Optional[str] = None
    cheapest_option: Optional[str] = None
    recommended_option: Optional[str] = None
    toll_total_estimate: Optional[float] = None
    ai_route_advice: str
    provider: str = "unavailable"
    data_verified: bool = False
