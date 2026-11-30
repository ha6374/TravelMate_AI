from pydantic import BaseModel, EmailStr, ConfigDict, Field, field_validator
from typing import Optional, Dict, Any
from datetime import datetime
from urllib.parse import urlsplit
from app.core.security import normalize_and_validate_indian_phone


class UserPreferenceBase(BaseModel):
    travel_style: Optional[str] = "balanced"
    diet_preference: Optional[str] = "any"
    default_budget_level: Optional[str] = "moderate"
    language: Optional[str] = "en"
    theme: Optional[str] = "light"
    notifications_enabled: Optional[bool] = True
    live_tracking_enabled: Optional[bool] = False
    custom_settings: Optional[Dict[str, Any]] = Field(default_factory=dict)

    @field_validator("travel_style")
    @classmethod
    def validate_travel_style(cls, value):
        allowed = {"balanced", "luxury", "backpacker", "adventurer"}
        if value is not None and value.strip().lower() not in allowed:
            raise ValueError("Invalid travel style.")
        return value.strip().lower() if value is not None else value

    @field_validator("diet_preference")
    @classmethod
    def validate_diet_preference(cls, value):
        allowed = {"vegetarian", "vegan", "halal", "any"}
        if value is not None and value.strip().lower() not in allowed:
            raise ValueError("Invalid diet preference.")
        return value.strip().lower() if value is not None else value

    @field_validator("default_budget_level")
    @classmethod
    def validate_budget_level(cls, value):
        allowed = {"budget", "moderate", "luxury"}
        if value is not None and value.strip().lower() not in allowed:
            raise ValueError("Invalid budget level.")
        return value.strip().lower() if value is not None else value

    @field_validator("language")
    @classmethod
    def validate_language(cls, value):
        allowed = {"en", "hi", "es", "fr"}
        if value is not None and value.strip().lower() not in allowed:
            raise ValueError("Unsupported language.")
        return value.strip().lower() if value is not None else value

    @field_validator("theme")
    @classmethod
    def validate_theme(cls, value):
        allowed = {"light", "dark", "system"}
        if value is not None and value.strip().lower() not in allowed:
            raise ValueError("Invalid theme.")
        return value.strip().lower() if value is not None else value


class UserPreferenceUpdate(UserPreferenceBase):
    pass


class UserPreferenceResponse(UserPreferenceBase):
    id: int
    user_id: int
    model_config = ConfigDict(from_attributes=True)


class UserCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(..., description="Indian mobile number")
    password: str = Field(..., min_length=8)
    confirm_password: Optional[str] = None
    accept_terms: Optional[bool] = True


class UserLogin(BaseModel):
    # Identifier can be either an Email or an Indian Mobile Number
    identifier: Optional[str] = None
    email: Optional[EmailStr] = None  # Backward compatibility
    password: str
    remember_me: Optional[bool] = False


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    phone: Optional[str] = None
    avatar_url: Optional[str] = Field(default=None, max_length=2048)

    @field_validator("avatar_url")
    @classmethod
    def validate_avatar_url(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        value = value.strip()
        if not value:
            return None
        if len(value) > 2048:
            raise ValueError("Avatar URL is too long.")
        parsed = urlsplit(value)
        if parsed.scheme.lower() not in {"http", "https"} or not parsed.hostname:
            raise ValueError("Avatar URL must be a valid HTTP or HTTPS URL.")
        if parsed.username or parsed.password:
            raise ValueError("Avatar URL must not contain embedded credentials.")
        return value

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters long.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        return normalize_and_validate_indian_phone(v)


class UserResponse(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    phone: Optional[str] = None
    role: str
    is_active: bool
    is_verified: bool
    is_phone_verified: bool
    avatar_url: Optional[str] = None
    created_at: datetime
    preference: Optional[UserPreferenceResponse] = None
    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    refresh_token: Optional[str] = None
    token_type: str = "bearer"
    user: UserResponse


class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(..., min_length=10)


class LogoutRequest(BaseModel):
    refresh_token: Optional[str] = None


class ForgotPasswordEmailRequest(BaseModel):
    email: EmailStr


class ForgotPasswordMobileRequest(BaseModel):
    phone: str


class VerifyOTPRequest(BaseModel):
    phone: str
    otp: str = Field(..., min_length=6, max_length=6)

    @field_validator("otp")
    @classmethod
    def validate_otp_digits(cls, value: str) -> str:
        if not value.isdigit():
            raise ValueError("OTP must contain exactly 6 digits.")
        return value


class ResetPasswordEmailRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8)
    confirm_password: str = Field(..., min_length=8)


class ResetPasswordMobileRequest(BaseModel):
    phone: str
    reset_token: str
    new_password: str = Field(..., min_length=8)
    confirm_password: str = Field(..., min_length=8)


class ResendVerificationRequest(BaseModel):
    email: EmailStr


class AuthMessageResponse(BaseModel):
    message: str
    success: bool = True
    requires_verification: Optional[bool] = False
    delivered: Optional[bool] = None
    cooldown_seconds: Optional[int] = None
    reset_token: Optional[str] = None
    dev_info: Optional[Dict[str, Any]] = None
