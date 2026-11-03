from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any
from datetime import datetime

class UserPreferenceBase(BaseModel):
    travel_style: Optional[str] = "balanced"
    diet_preference: Optional[str] = "any"
    default_budget_level: Optional[str] = "moderate"
    language: Optional[str] = "en"
    theme: Optional[str] = "light"
    notifications_enabled: Optional[bool] = True
    live_tracking_enabled: Optional[bool] = False
    custom_settings: Optional[Dict[str, Any]] = {}

class UserPreferenceUpdate(UserPreferenceBase):
    pass

class UserPreferenceResponse(UserPreferenceBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone: Optional[str] = None
    role: Optional[str] = "traveler"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    phone: Optional[str] = None
    role: str
    is_active: bool
    avatar_url: Optional[str] = None
    created_at: datetime
    preference: Optional[UserPreferenceResponse] = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
