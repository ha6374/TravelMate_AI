import re
import secrets
import hashlib
from datetime import datetime, timedelta, timezone
from typing import Optional, Any, Union
from jose import jwt
import bcrypt
from app.core.config import settings

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def hash_token(token: str) -> str:
    """Computes SHA-256 hash of a verification or reset token for secure storage."""
    return hashlib.sha256(token.encode('utf-8')).hexdigest()

def generate_secure_token() -> str:
    """Generates a 43-character cryptographically secure URL-safe token."""
    return secrets.token_urlsafe(32)

def generate_secure_otp() -> str:
    """Generates a cryptographically secure 6-digit numeric OTP (100000 - 999999)."""
    return f"{secrets.randbelow(900000) + 100000}"

def create_access_token(
    subject: Union[str, Any],
    expires_delta: Optional[timedelta] = None,
    token_version: Optional[int] = None,
) -> str:
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "type": "access",
        "jti": secrets.token_urlsafe(16),
    }
    if token_version is not None:
        to_encode["tv"] = token_version
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def create_refresh_token(
    subject: Union[str, Any],
    expires_delta: Optional[timedelta] = None,
    token_version: Optional[int] = None,
) -> str:
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "type": "refresh",
        "jti": secrets.token_urlsafe(16),
    }
    if token_version is not None:
        to_encode["tv"] = token_version
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except Exception:
        return None

def normalize_and_validate_indian_phone(phone: str) -> str:
    """
    Validates and normalizes an Indian mobile number.
    Returns normalized '+91XXXXXXXXXX' format.
    Raises ValueError on invalid format.
    """
    if not phone:
        raise ValueError("Mobile number is required.")
    
    cleaned = re.sub(r'[\s\-\(\)]', '', phone.strip())
    
    # Check for leading country code / zero
    if cleaned.startswith("+91"):
        cleaned = cleaned[3:]
    elif cleaned.startswith("91") and len(cleaned) == 12:
        cleaned = cleaned[2:]
    elif cleaned.startswith("0") and len(cleaned) == 11:
        cleaned = cleaned[1:]

    # Must now be exactly 10 digits starting with 6, 7, 8, or 9
    if not re.match(r'^[6-9]\d{9}$', cleaned):
        raise ValueError("Invalid Indian mobile number. Must be a 10-digit number starting with 6, 7, 8, or 9.")
        
    return f"+91{cleaned}"

def validate_password_strength(password: str) -> None:
    """
    Enforces strong password policy:
    - At least 8 characters
    - At least 1 uppercase letter
    - At least 1 lowercase letter
    - At least 1 digit
    - At least 1 special character
    """
    if not password or len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if len(password.encode("utf-8")) > 72:
        raise ValueError("Password must not exceed 72 UTF-8 bytes.")
    if not re.search(r'[A-Z]', password):
        raise ValueError("Password must contain at least one uppercase letter (A-Z).")
    if not re.search(r'[a-z]', password):
        raise ValueError("Password must contain at least one lowercase letter (a-z).")
    if not re.search(r'[0-9]', password):
        raise ValueError("Password must contain at least one number (0-9).")
    if not re.search(r'[!@#$%^&*()_+\-=\[\]{};\':"\\|,.<>\/?]', password):
        raise ValueError("Password must contain at least one special character (!@#$%^&* etc.).")
