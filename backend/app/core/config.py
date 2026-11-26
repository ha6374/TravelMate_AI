import os
import json
import secrets
import logging
from typing import List
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger("travelmate.config")

_WEAK_SECRET_MARKERS = (
    "change_me",
    "change-me",
    "changeme",
    "secret",
    "default",
    "travelmate-ai-super-secret",
    "placeholder",
    "your-secret",
    "your_secret",
    "example",
    "insecure",
    "replace",
)


def _is_weak_secret(value: str) -> bool:
    cleaned = (value or "").strip()
    if len(cleaned) < 32 or len(set(cleaned)) < 8:
        return True
    lowered = cleaned.lower()
    return any(marker in lowered for marker in _WEAK_SECRET_MARKERS)


class Settings:
    def __init__(self):
        self.PROJECT_NAME: str = os.getenv("PROJECT_NAME", "TravelMate AI")
        self.ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
        self.DEBUG: bool = os.getenv("DEBUG", "True").lower() in ("true", "1")
        self.API_V1_STR: str = os.getenv("API_V1_STR", "/api/v1")
        self.FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")

        # Security & JWT
        self.ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
        self.ACCESS_TOKEN_EXPIRE_MINUTES: int = int(
            os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
        )
        self.REFRESH_TOKEN_EXPIRE_DAYS: int = int(os.getenv("JWT_REFRESH_TOKEN_EXPIRE_DAYS", "7"))

        raw_secret = (os.getenv("JWT_SECRET_KEY") or os.getenv("SECRET_KEY") or "").strip()
        if _is_weak_secret(raw_secret):
            if not self.is_development:
                raise RuntimeError(
                    "Security configuration error: JWT_SECRET_KEY/SECRET_KEY must be set to a strong "
                    "non-placeholder value (>= 32 characters) outside development."
                )
            logger.warning(
                "JWT_SECRET_KEY/SECRET_KEY is missing or uses a placeholder in development mode; "
                "using an ephemeral per-process secret key."
            )
            self.SECRET_KEY: str = secrets.token_urlsafe(48)
        else:
            self.SECRET_KEY = raw_secret
        self.JWT_SECRET_KEY: str = self.SECRET_KEY

        # Verification & Recovery Lifecycles
        self.REQUIRE_EMAIL_VERIFICATION: bool = os.getenv("REQUIRE_EMAIL_VERIFICATION", "True").lower() in ("true", "1")
        self.EMAIL_VERIFICATION_EXPIRE_HOURS: int = int(os.getenv("EMAIL_VERIFICATION_EXPIRE_HOURS", "24"))
        self.PASSWORD_RESET_EXPIRE_MINUTES: int = int(os.getenv("PASSWORD_RESET_EXPIRE_MINUTES", "15"))
        self.OTP_EXPIRE_MINUTES: int = int(os.getenv("OTP_EXPIRE_MINUTES", "5"))
        self.OTP_MAX_ATTEMPTS: int = int(os.getenv("OTP_MAX_ATTEMPTS", "5"))
        self.OTP_RESEND_COOLDOWN_SECONDS: int = int(os.getenv("OTP_RESEND_COOLDOWN_SECONDS", "60"))

        # SMTP Configuration
        self.SMTP_HOST: str = os.getenv("SMTP_HOST", "")
        self.SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
        self.SMTP_USERNAME: str = os.getenv("SMTP_USERNAME", "")
        self.SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
        self.SMTP_FROM_EMAIL: str = os.getenv("SMTP_FROM_EMAIL", "noreply@travelmate.ai")
        self.SMTP_FROM_NAME: str = os.getenv("SMTP_FROM_NAME", "TravelMate AI")
        self.SMTP_USE_TLS: bool = os.getenv("SMTP_USE_TLS", "True").lower() in ("true", "1")

        # SMS Configuration (Provider abstraction: console, twilio, fast2sms, msg91)
        self.SMS_PROVIDER: str = os.getenv("SMS_PROVIDER", "console")
        self.SMS_API_KEY: str = os.getenv("SMS_API_KEY", "")
        self.SMS_SENDER_ID: str = os.getenv("SMS_SENDER_ID", "TRVLM8")
        self.TWILIO_ACCOUNT_SID: str = os.getenv("TWILIO_ACCOUNT_SID", "")
        self.TWILIO_AUTH_TOKEN: str = os.getenv("TWILIO_AUTH_TOKEN", "")
        self.TWILIO_FROM_NUMBER: str = os.getenv("TWILIO_FROM_NUMBER", "")

        # Database
        self.DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./travelmate.db")

        # Integrations
        self.GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
        self.GOOGLE_MAPS_API_KEY: str = os.getenv("GOOGLE_MAPS_API_KEY", "")
        self.OPEN_METEO_BASE_URL: str = os.getenv("OPEN_METEO_BASE_URL", "https://api.open-meteo.com/v1")

    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT.lower().strip() in ("development", "dev", "local", "test")

    @property
    def allow_demo_account(self) -> bool:
        if not self.is_development:
            return False
        return os.getenv("ENABLE_DEMO_ACCOUNT", "True").lower() in ("true", "1")

    @property
    def cors_origins(self) -> List[str]:
        raw = os.getenv(
            "CORS_ORIGINS",
            '["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000", "http://localhost:8000"]',
        )
        try:
            return json.loads(raw)
        except Exception:
            return ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"]


settings = Settings()
