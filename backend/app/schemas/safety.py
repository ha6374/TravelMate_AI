from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict

class EmergencyContactCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    relationship: str = Field(default="Family", max_length=60)
    phone_number: str = Field(..., min_length=5, max_length=30)
    email: Optional[str] = None
    is_primary: bool = False

class EmergencyContactResponse(BaseModel):
    id: int
    user_id: int
    name: str
    relation: Optional[str] = "Family"
    relationship: Optional[str] = "Family"
    phone_number: str
    email: Optional[str] = None
    is_primary: bool = False
    model_config = ConfigDict(from_attributes=True)

class SOSAlertRequest(BaseModel):
    latitude: float
    longitude: float
    message: Optional[str] = "EMERGENCY: I require urgent assistance."
    location_address: Optional[str] = None
    battery_level: Optional[int] = Field(default=None, ge=0, le=100)

class LocationShareRequest(BaseModel):
    latitude: float
    longitude: float
    recipient_phone: Optional[str] = None
    recipient_email: Optional[str] = None
    share_duration_minutes: int = Field(default=120, ge=1, le=1440)

class EmergencyFacility(BaseModel):
    id: str
    name: str
    type: str
    distance_km: Optional[float] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    is_open_now: Optional[bool] = None
    latitude: float
    longitude: float

class Helpline(BaseModel):
    name: str
    number: str
    description: str
    category: str

class SafetyHubResponse(BaseModel):
    user_location: Dict[str, float]
    status: str
    hospitals: List[EmergencyFacility]
    police_stations: List[EmergencyFacility]
    helplines: List[Helpline]
    location_safety_score: Optional[int] = None
    safety_advisory: str
    emergency_ai_guidance: str
