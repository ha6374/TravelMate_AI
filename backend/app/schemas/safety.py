from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict, Any

class EmergencyContactCreate(BaseModel):
    name: str
    relationship: str = "Family"
    phone_number: str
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
    battery_level: Optional[int] = None

class LocationShareRequest(BaseModel):
    latitude: float
    longitude: float
    recipient_phone: Optional[str] = None
    recipient_email: Optional[str] = None
    share_duration_minutes: int = 120

class EmergencyFacility(BaseModel):
    id: str
    name: str
    type: str  # hospital, police, fire, embassy
    distance_km: float
    address: str
    phone: str
    is_open_24x7: bool = True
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
    location_safety_score: int  # 0 to 100
    safety_advisory: str
    emergency_ai_guidance: str
