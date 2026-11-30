import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter, Body, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
    decode_access_token,
    hash_token,
    generate_secure_token,
    generate_secure_otp,
    normalize_and_validate_indian_phone,
    validate_password_strength,
)
from app.core.deps import get_current_user, oauth2_scheme
from app.core.rate_limiter import rate_limiter
from app.models.user import User, UserPreference
from app.models.auth import (
    EmailVerificationToken,
    PasswordResetToken,
    OTPVerification,
    RefreshToken,
    RevokedToken,
)
from app.schemas.user import (
    UserCreate,
    UserLogin,
    UserResponse,
    Token,
    RefreshTokenRequest,
    LogoutRequest,
    ForgotPasswordEmailRequest,
    ForgotPasswordMobileRequest,
    VerifyOTPRequest,
    ResetPasswordEmailRequest,
    ResetPasswordMobileRequest,
    ResendVerificationRequest,
    AuthMessageResponse,
)
from app.services.email_service import EmailService
from app.services.sms_service import sms_provider_instance

logger = logging.getLogger("travelmate.auth")
router = APIRouter(prefix="/auth", tags=["Authentication & Account Security"])


def _issue_session_tokens(db: Session, user: User, access_delta: Optional[timedelta] = None) -> tuple[str, str]:
    """Issues a new access token and persists a rotated refresh token in the database."""
    token_version = user.token_version or 0
    access_token = create_access_token(
        user.id,
        expires_delta=access_delta,
        token_version=token_version,
    )
    refresh_token = create_refresh_token(user.id, token_version=token_version)
    refresh_expires = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(refresh_token),
            expires_at=refresh_expires,
            is_revoked=False,
        )
    )
    return access_token, refresh_token


def _revoke_user_sessions(db: Session, user: User, bump_token_version: bool = False) -> None:
    """Revokes all active refresh tokens and optionally invalidates all access tokens for a user."""
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user.id,
        RefreshToken.is_revoked == False,
    ).update({"is_revoked": True})
    if bump_token_version:
        user.token_version = (user.token_version or 0) + 1


def _revoke_access_token_jti(db: Session, token: Optional[str], user_id: int) -> None:
    """Revokes a specific access token by JTI if present."""
    if not token:
        return
    payload = decode_access_token(token)
    if not payload or payload.get("type") != "access":
        return

    if payload.get("sub") != str(user_id):
        return

    jti = payload.get("jti")
    if not isinstance(jti, str) or not jti.strip():
        return
    existing = db.query(RevokedToken.id).filter(RevokedToken.jti == jti).first()
    if existing:
        return
    exp_ts = payload.get("exp")
    expires_at = datetime.fromtimestamp(exp_ts, tz=timezone.utc) if isinstance(exp_ts, (int, float)) else None
    db.add(RevokedToken(jti=jti, user_id=user_id, expires_at=expires_at))


def ensure_demo_user(db: Session) -> Optional[User]:
    """Ensures default Alex Traveler demo user is available in development mode only."""
    if not settings.allow_demo_account:
        return None

    user = db.query(User).filter(User.email == "demo@travelmate.ai").first()
    if not user:
        user = User(
            email="demo@travelmate.ai",
            hashed_password=get_password_hash("password123"),
            full_name="Alex Traveler",
            phone="+919876543210",
            role="traveler",
            is_active=True,
            is_verified=True,
            is_phone_verified=True,
            avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80"
        )
        try:
            db.add(user)
            db.flush()

            pref = UserPreference(
                user_id=user.id,
                travel_style="balanced",
                diet_preference="vegetarian",
                default_budget_level="moderate",
                language="en",
                theme="light"
            )
            db.add(pref)
            db.commit()
            db.refresh(user)
        except Exception:
            db.rollback()
            logger.exception("Demo account creation transaction failed")
            raise
    else:
        # Guarantee demo user is active & verified in development mode
        if not user.is_verified or not user.is_active or user.phone != "+919876543210":
            try:
                user.is_verified = True
                user.is_active = True
                user.phone = "+919876543210"
                db.commit()
            except Exception:
                db.rollback()
                logger.exception("Demo account update transaction failed")
                raise
    return user


@router.post("/register", response_model=AuthMessageResponse)
async def register(
    user_in: UserCreate,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Module 9: User Signup
    - Validates all fields, Indian mobile format, and password complexity.
    - Prevents duplicate email or phone registration.
    - Always assigns role="traveler" for public registrations.
    - Stores hashed password using bcrypt.
    - Dispatches secure email verification link.
    """
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.enforce(f"reg:{client_ip}", max_attempts=10, window_seconds=300, action_name="registrations")

    # 1. Validate Terms and Conditions
    if user_in.accept_terms is False:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must accept the Terms and Conditions to create an account."
        )

    # 2. Validate Password Match
    if user_in.confirm_password and user_in.password != user_in.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Passwords do not match."
        )

    # 3. Validate Password Strength
    try:
        validate_password_strength(user_in.password)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))

    # 4. Validate and Normalize Indian Mobile Number
    try:
        normalized_phone = normalize_and_validate_indian_phone(user_in.phone)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))

    # 5. Check if email already registered
    existing_email = db.query(User).filter(User.email == user_in.email.lower().strip()).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address is already registered."
        )

    # 6. Check if mobile number already registered
    existing_phone = db.query(User).filter(User.phone == normalized_phone).first()
    if existing_phone:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this mobile number is already registered."
        )

    # 7. Create User (always assign traveler role on public registration)
    user = User(
        email=user_in.email.lower().strip(),
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name.strip(),
        phone=normalized_phone,
        role="traveler",
        is_active=True,
        is_verified=False,
        is_phone_verified=False,
        avatar_url="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80"
    )
    # Create user, preferences and verification token atomically.
    raw_token = generate_secure_token()
    token_h = hash_token(raw_token)
    expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS)

    try:
        db.add(user)
        db.flush()

        pref = UserPreference(user_id=user.id)
        db.add(pref)

        verification_record = EmailVerificationToken(
            user_id=user.id,
            token_hash=token_h,
            expires_at=expires_at,
            is_used=False
        )
        db.add(verification_record)

        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        logger.exception("Registration transaction failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to complete registration. Please try again."
        )

    # 9. Send Email Verification safely
    try:
        email_status = EmailService.send_verification_email(
            to_email=user.email,
            full_name=user.full_name,
            token=raw_token
        )
    except Exception as e:
        logger.error("Verification email dispatch failed (%s)", type(e).__name__)
        email_status = {"delivered": False, "is_dev_mode": False}

    is_dev_sim = bool(email_status.get("is_dev_mode") and settings.is_development)
    dev_info = None
    if is_dev_sim:
        dev_info = {
            "is_dev_mode": True,
            "verification_url": email_status.get("verification_url"),
            "token": raw_token
        }

    delivered = bool(email_status.get("delivered"))
    if delivered:
        msg = f"Registration successful! A verification link has been sent to {user.email}. Please verify your email before logging in."
    elif is_dev_sim:
        msg = f"Registration successful! Verification link generated in development mode for {user.email}. Please verify your email before logging in."
    else:
        msg = f"Registration successful, but we could not deliver the verification email to {user.email} right now. Please try Resend Verification shortly."

    return AuthMessageResponse(
        success=True,
        requires_verification=True,
        delivered=delivered,
        message=msg,
        dev_info=dev_info
    )


@router.get("/verify-email", response_model=AuthMessageResponse)
def verify_email(token: str, db: Session = Depends(get_db)):
    """
    Module 9: Email Verification Link Receiver
    Verifies the cryptographic token, validates expiration, and marks account verified.
    """
    if not token or len(token) < 10:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid verification token.")

    token_h = hash_token(token.strip())
    record = db.query(EmailVerificationToken).filter(EmailVerificationToken.token_hash == token_h).first()

    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification token not found or invalid."
        )

    if record.is_used:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This verification token has already been used. Please log in."
        )

    now_utc = datetime.now(timezone.utc)
    record_expires = record.expires_at.replace(tzinfo=timezone.utc) if record.expires_at.tzinfo is None else record.expires_at
    if now_utc > record_expires:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This verification link has expired. Please request a new verification email."
        )

    # Activate User
    user = db.query(User).filter(User.id == record.user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    try:
        user.is_verified = True
        user.is_active = True
        record.is_used = True
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Email verification transaction failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to verify email. Please try again."
        )

    return AuthMessageResponse(
        success=True,
        message="Your email has been successfully verified! You can now sign in to your TravelMate AI account."
    )


@router.post("/resend-verification", response_model=AuthMessageResponse)
def resend_verification(
    req: ResendVerificationRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    """Resends email verification link with cooldown and rate limiting."""
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.enforce(f"resend_verify:{client_ip}", max_attempts=3, window_seconds=300, action_name="resend requests")

    email_clean = req.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()

    generic_msg = "If an unverified account exists with this email address, a new verification link has been sent."

    if not user or user.is_verified:
        return AuthMessageResponse(success=True, message=generic_msg)

    # Invalidate previous unused verification tokens
    db.query(EmailVerificationToken).filter(
        EmailVerificationToken.user_id == user.id,
        EmailVerificationToken.is_used == False
    ).update({"is_used": True})

    raw_token = generate_secure_token()
    token_h = hash_token(raw_token)
    expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS)

    verification_record = EmailVerificationToken(
        user_id=user.id,
        token_hash=token_h,
        expires_at=expires_at,
        is_used=False
    )
    try:
        db.add(verification_record)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Resend verification transaction failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to resend verification email. Please try again."
        )

    try:
        email_status = EmailService.send_verification_email(
            to_email=user.email,
            full_name=user.full_name,
            token=raw_token
        )
    except Exception as e:
        logger.error("Resend verification email failed (%s)", type(e).__name__)
        email_status = {"delivered": False, "is_dev_mode": False}

    is_dev_sim = bool(email_status.get("is_dev_mode") and settings.is_development)
    delivered = bool(email_status.get("delivered"))
    if not delivered and not is_dev_sim:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to deliver verification email right now. Please try again later."
        )

    dev_info = None
    if is_dev_sim:
        dev_info = {
            "is_dev_mode": True,
            "verification_url": email_status.get("verification_url"),
            "token": raw_token
        }

    return AuthMessageResponse(
        success=True,
        delivered=delivered,
        message=f"A fresh verification email has been sent to {user.email}." if delivered else f"Verification email simulated in development mode for {user.email}.",
        dev_info=dev_info
    )


@router.post("/login", response_model=Token)
def login(
    login_in: UserLogin,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Module 9: User Login
    Supports login via Email Address OR Indian Mobile Number.
    Enforces rate limiting, failed attempt lockouts, and persistent refresh tokens.
    """
    if settings.allow_demo_account:
        ensure_demo_user(db)

    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.enforce(f"login_ip:{client_ip}", max_attempts=15, window_seconds=60, action_name="login attempts")

    raw_identifier = login_in.identifier or login_in.email
    if not raw_identifier:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email address or Mobile number is required."
        )

    identifier = raw_identifier.strip()
    user: Optional[User] = None

    if "@" in identifier:
        user = db.query(User).filter(User.email == identifier.lower()).first()
    else:
        try:
            normalized_phone = normalize_and_validate_indian_phone(identifier)
            user = db.query(User).filter(User.phone == normalized_phone).first()
        except ValueError:
            user = db.query(User).filter(User.phone == identifier).first()

    user_key = identifier.lower()
    rate_limiter.enforce(f"login_user:{user_key}", max_attempts=5, window_seconds=60, action_name="login attempts for this account")

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect credentials or unregistered account.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Check Account Lockout
    if user.locked_until:
        now_utc = datetime.now(timezone.utc)
        locked_time = user.locked_until.replace(tzinfo=timezone.utc) if user.locked_until.tzinfo is None else user.locked_until
        if now_utc < locked_time:
            remaining_mins = max(1, int((locked_time - now_utc).total_seconds() / 60))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Account is temporarily locked due to multiple failed login attempts. Try again in {remaining_mins} minutes."
            )
        else:
            user.locked_until = None
            user.failed_login_attempts = 0
            try:
                db.commit()
            except Exception:
                db.rollback()
                logger.exception("Login lockout reset transaction failed")
                raise HTTPException(
                    status_code=500,
                    detail="Unable to process login. Please try again."
                )

    # Verify Password
    if not verify_password(login_in.password, user.hashed_password):
        user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
        if user.failed_login_attempts >= 5:
            user.locked_until = datetime.now(timezone.utc) + timedelta(minutes=15)
            try:
                db.commit()
            except Exception:
                db.rollback()
                logger.exception("Login account lockout transaction failed")
                raise HTTPException(
                    status_code=500,
                    detail="Unable to process login. Please try again."
                )
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many failed login attempts. Account temporarily locked for 15 minutes."
            )
        try:
            db.commit()
        except Exception:
            db.rollback()
            logger.exception("Failed login attempt transaction failed")
            raise HTTPException(
                status_code=500,
                detail="Unable to process login. Please try again."
            )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Incorrect password. {5 - user.failed_login_attempts} attempts remaining before temporary lockout.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Account checks
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact support."
        )

    # Email Verification Check (demo user exempt only in development mode)
    is_dev_demo = settings.allow_demo_account and user.email == "demo@travelmate.ai"
    if settings.REQUIRE_EMAIL_VERIFICATION and not user.is_verified and not is_dev_demo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your email is not verified. Please verify your email before signing in or click Resend Verification."
        )

    # Successful login: reset failed attempts and persist session refresh token
    user.failed_login_attempts = 0
    user.locked_until = None
    rate_limiter.reset(f"login_user:{user_key}")

    token_delta = (
        timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        if login_in.remember_me
        else timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    try:
        access_token, refresh_token = _issue_session_tokens(db, user, access_delta=token_delta)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Successful login session transaction failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to create login session. Please try again."
        )

    return Token(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user)
    )


@router.post("/refresh", response_model=Token)
def refresh_access_token(
    req: RefreshTokenRequest,
    db: Session = Depends(get_db)
):
    """
    Rotates an active, non-expired, non-revoked refresh token and issues a new
    access/refresh token pair. Detects replay of revoked tokens and revokes
    all active refresh tokens for the affected user.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired refresh token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    payload = decode_access_token(req.refresh_token)
    if not payload or payload.get("type") != "refresh" or not payload.get("sub"):
        raise credentials_exception

    token_h = hash_token(req.refresh_token)
    record = db.query(RefreshToken).filter(RefreshToken.token_hash == token_h).first()
    if not record:
        raise credentials_exception

    # Ensure the JWT subject matches the owner of the stored refresh token.
    if payload.get("sub") != str(record.user_id):
        raise credentials_exception

    if record.is_revoked:
        # Replay / reuse detection: revoke all active refresh tokens for this user
        db.query(RefreshToken).filter(
            RefreshToken.user_id == record.user_id,
            RefreshToken.is_revoked == False,
        ).update({"is_revoked": True})
        try:
            db.commit()
        except Exception:
            db.rollback()
            logger.exception("Refresh-token replay revocation failed")
            raise HTTPException(status_code=500, detail="Unable to validate session. Please try again.")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token has been revoked",
            headers={"WWW-Authenticate": "Bearer"},
        )

    now_utc = datetime.now(timezone.utc)
    record_expires = record.expires_at.replace(tzinfo=timezone.utc) if record.expires_at.tzinfo is None else record.expires_at
    if now_utc > record_expires:
        record.is_revoked = True
        try:
            db.commit()
        except Exception:
            db.rollback()
            logger.exception("Expired refresh-token cleanup failed")
            raise HTTPException(status_code=500, detail="Unable to validate session. Please try again.")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.query(User).filter(User.id == record.user_id).first()
    if not user:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is deactivated"
        )
    if "tv" in payload and payload["tv"] != (user.token_version or 0):
        record.is_revoked = True
        try:
            db.commit()
        except Exception:
            db.rollback()
            logger.exception("Refresh-token version-mismatch revocation failed")
            raise HTTPException(status_code=500, detail="Unable to validate session. Please try again.")
        raise credentials_exception

    # Rotate refresh token atomically.
    try:
        record.is_revoked = True
        access_token, new_refresh_token = _issue_session_tokens(db, user)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Refresh token rotation transaction failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to refresh session. Please try again."
        )

    return Token(
        access_token=access_token,
        refresh_token=new_refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user)
    )


@router.post("/forgot-password/email", response_model=AuthMessageResponse)
def forgot_password_email(
    req: ForgotPasswordEmailRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Module 9: Option 1 — Email Password Recovery
    Generates secure reset token with 15-minute expiration and sends reset link.
    Returns generic response to prevent account enumeration.
    """
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.enforce(f"fp_email:{client_ip}", max_attempts=5, window_seconds=300, action_name="password reset requests")

    email_clean = req.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()

    generic_msg = "If an account is associated with this email, password recovery instructions have been sent."

    if not user:
        return AuthMessageResponse(success=True, message=generic_msg)

    # Invalidate previous unused reset tokens for this user
    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.is_used == False
    ).update({"is_used": True})

    raw_token = generate_secure_token()
    token_h = hash_token(raw_token)
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=settings.PASSWORD_RESET_EXPIRE_MINUTES)

    reset_record = PasswordResetToken(
        user_id=user.id,
        token_hash=token_h,
        expires_at=expires_at,
        is_used=False
    )
    try:
        db.add(reset_record)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Forgot-password email transaction failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process password recovery. Please try again."
        )

    try:
        email_status = EmailService.send_password_reset_email(
            to_email=user.email,
            full_name=user.full_name,
            token=raw_token
        )
    except Exception as e:
        logger.error("Password reset email dispatch failed (%s)", type(e).__name__)
        email_status = {"delivered": False, "is_dev_mode": False}

    is_dev_sim = bool(email_status.get("is_dev_mode") and settings.is_development)
    delivered = bool(email_status.get("delivered"))
    if not delivered and not is_dev_sim:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email delivery service is currently unavailable. Please try again later."
        )

    dev_info = None
    if is_dev_sim:
        dev_info = {
            "is_dev_mode": True,
            "reset_url": email_status.get("reset_url"),
            "token": raw_token
        }

    return AuthMessageResponse(
        success=True,
        delivered=delivered,
        message=generic_msg,
        dev_info=dev_info
    )


@router.post("/reset-password/email", response_model=AuthMessageResponse)
def reset_password_email(
    req: ResetPasswordEmailRequest,
    db: Session = Depends(get_db)
):
    """
    Module 9: Password Reset Completion (Email Token)
    Validates token expiration, updates password hash, and invalidates existing sessions.
    """
    if req.new_password != req.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password and confirm password do not match."
        )

    try:
        validate_password_strength(req.new_password)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))

    token_h = hash_token(req.token.strip())
    record = db.query(PasswordResetToken).filter(PasswordResetToken.token_hash == token_h).first()

    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or unrecognized password reset token."
        )

    if record.is_used:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset token has already been used. Please request a new one."
        )

    now_utc = datetime.now(timezone.utc)
    record_expires = record.expires_at.replace(tzinfo=timezone.utc) if record.expires_at.tzinfo is None else record.expires_at
    if now_utc > record_expires:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link has expired. Please submit a new recovery request."
        )

    user = db.query(User).filter(User.id == record.user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    # Update password securely and invalidate all active sessions atomically.
    try:
        user.hashed_password = get_password_hash(req.new_password)
        user.failed_login_attempts = 0
        user.locked_until = None
        record.is_used = True
        _revoke_user_sessions(db, user, bump_token_version=True)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Email password reset transaction failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to reset password. Please try again."
        )

    # Best-effort confirmation email
    try:
        EmailService.send_password_changed_notification(user.email, user.full_name)
    except Exception as e:
        logger.error("Password changed notification failed (%s)", type(e).__name__)

    return AuthMessageResponse(
        success=True,
        message="Your password has been successfully reset! You can now sign in with your new credentials."
    )


@router.post("/forgot-password/mobile", response_model=AuthMessageResponse)
async def forgot_password_mobile(
    req: ForgotPasswordMobileRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Module 9: Option 2 — Mobile Number Recovery (OTP)
    Generates cryptographically secure 6-digit OTP, stores hashed token, and dispatches via configured SMS provider.
    Enforces cooldown and generic enumeration resistance.
    """
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.enforce(f"fp_mobile:{client_ip}", max_attempts=5, window_seconds=300, action_name="OTP requests")

    try:
        normalized_phone = normalize_and_validate_indian_phone(req.phone)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))

    generic_msg = "If this mobile number is registered, a 6-digit verification OTP has been sent."
    now_utc = datetime.now(timezone.utc)

    user = db.query(User).filter(User.phone == normalized_phone).first()

    # Check cooldown without revealing whether the account exists.
    recent_otp = db.query(OTPVerification).filter(
        OTPVerification.phone == normalized_phone,
        OTPVerification.purpose == "password_reset"
    ).order_by(OTPVerification.created_at.desc()).first()

    if recent_otp and recent_otp.created_at:
        otp_created = recent_otp.created_at.replace(tzinfo=timezone.utc) if recent_otp.created_at.tzinfo is None else recent_otp.created_at
        elapsed_seconds = (now_utc - otp_created).total_seconds()
        if elapsed_seconds < settings.OTP_RESEND_COOLDOWN_SECONDS:
            return AuthMessageResponse(
                success=True,
                message=generic_msg,
                cooldown_seconds=settings.OTP_RESEND_COOLDOWN_SECONDS
            )

    if not user:
        return AuthMessageResponse(
            success=True,
            message=generic_msg,
            cooldown_seconds=settings.OTP_RESEND_COOLDOWN_SECONDS
        )

    # Invalidate previous unverified OTPs
    db.query(OTPVerification).filter(
        OTPVerification.phone == normalized_phone,
        OTPVerification.purpose == "password_reset",
        OTPVerification.is_verified == False
    ).delete()

    otp = generate_secure_otp()
    otp_h = hash_token(otp)
    expires_at = now_utc + timedelta(minutes=settings.OTP_EXPIRE_MINUTES)

    otp_record = OTPVerification(
        user_id=user.id,
        phone=normalized_phone,
        otp_hash=otp_h,
        purpose="password_reset",
        attempts=0,
        max_attempts=settings.OTP_MAX_ATTEMPTS,
        expires_at=expires_at,
        is_verified=False
    )
    try:
        db.add(otp_record)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Password reset OTP creation transaction failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process OTP request. Please try again."
        )

    try:
        sms_res = await sms_provider_instance.send_otp(normalized_phone, otp, purpose="password_reset")
    except Exception as e:
        logger.error("SMS OTP dispatch failed (%s)", type(e).__name__)
        sms_res = {"delivered": False, "is_dev_mode": False}

    is_dev_sim = bool(sms_res.get("is_dev_mode") and settings.is_development)
    delivered = bool(sms_res.get("delivered"))
    if not delivered and not is_dev_sim:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="SMS delivery service is currently unavailable. Please try again later."
        )

    dev_info = None
    if is_dev_sim:
        dev_info = {
            "is_dev_mode": True,
            "otp": otp,
            "message": "Dev mode: Real SMS not dispatched. Use this OTP for verification."
        }

    return AuthMessageResponse(
        success=True,
        delivered=delivered,
        message=generic_msg,
        cooldown_seconds=settings.OTP_RESEND_COOLDOWN_SECONDS,
        dev_info=dev_info
    )


@router.post("/verify-otp", response_model=AuthMessageResponse)
def verify_otp(
    req: VerifyOTPRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Module 9: OTP Verification
    Verifies 6-digit OTP, enforces attempt threshold, and issues short-lived password reset session token.
    """
    try:
        normalized_phone = normalize_and_validate_indian_phone(req.phone)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))

    record = db.query(OTPVerification).filter(
        OTPVerification.phone == normalized_phone,
        OTPVerification.purpose == "password_reset",
        OTPVerification.is_verified == False
    ).order_by(OTPVerification.created_at.desc()).first()

    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No pending OTP request found for this mobile number or OTP has already been verified."
        )

    now_utc = datetime.now(timezone.utc)
    record_expires = record.expires_at.replace(tzinfo=timezone.utc) if record.expires_at.tzinfo is None else record.expires_at
    if now_utc > record_expires:
        try:
            db.delete(record)
            db.commit()
        except Exception:
            db.rollback()
            logger.exception("Expired OTP cleanup failed")
            raise HTTPException(status_code=500, detail="Unable to process OTP. Please try again.")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This OTP has expired. Please request a new OTP."
        )

    # Check attempt limit
    if record.attempts >= record.max_attempts:
        try:
            db.delete(record)
            db.commit()
        except Exception:
            db.rollback()
            logger.exception("OTP attempt-limit cleanup failed")
            raise HTTPException(status_code=500, detail="Unable to process OTP. Please try again.")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Too many incorrect OTP attempts. For security, please request a new OTP."
        )

    record.attempts += 1
    input_otp_hash = hash_token(req.otp.strip())

    if input_otp_hash != record.otp_hash:
        remaining = record.max_attempts - record.attempts
        try:
            if remaining <= 0:
                db.delete(record)
            db.commit()
        except Exception:
            db.rollback()
            logger.exception("OTP failed-attempt transaction failed")
            raise HTTPException(status_code=500, detail="Unable to process OTP. Please try again.")

        if remaining <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Too many incorrect OTP attempts. Please request a new OTP."
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid OTP. {remaining} attempt(s) remaining."
        )

    # Successful OTP match: issue reset session token
    raw_reset_token = generate_secure_token()
    record.is_verified = True
    record.reset_token_hash = hash_token(raw_reset_token)
    try:
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("OTP verification transaction failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to verify OTP. Please try again."
        )

    return AuthMessageResponse(
        success=True,
        message="OTP verified successfully. You may now reset your password.",
        reset_token=raw_reset_token
    )


@router.post("/reset-password/mobile", response_model=AuthMessageResponse)
def reset_password_mobile(
    req: ResetPasswordMobileRequest,
    db: Session = Depends(get_db)
):
    """
    Module 9: Password Reset Completion (Mobile OTP Session)
    Validates reset token issued after OTP verification, updates password, and invalidates active sessions.
    """
    try:
        normalized_phone = normalize_and_validate_indian_phone(req.phone)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))

    if req.new_password != req.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password and confirm password do not match."
        )

    try:
        validate_password_strength(req.new_password)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))

    reset_token_h = hash_token(req.reset_token.strip())
    otp_record = db.query(OTPVerification).filter(
        OTPVerification.phone == normalized_phone,
        OTPVerification.reset_token_hash == reset_token_h,
        OTPVerification.is_verified == True
    ).first()

    if not otp_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset session. Please repeat mobile OTP verification."
        )

    now_utc = datetime.now(timezone.utc)
    record_expires = otp_record.expires_at.replace(tzinfo=timezone.utc) if otp_record.expires_at.tzinfo is None else otp_record.expires_at
    if now_utc > record_expires + timedelta(minutes=10):
        try:
            db.delete(otp_record)
            db.commit()
        except Exception:
            db.rollback()
            logger.exception("Expired mobile reset-session cleanup failed")
            raise HTTPException(
                status_code=500,
                detail="Unable to process password reset. Please try again."
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset session timed out. Please request a new OTP."
        )

    user = db.query(User).filter(User.phone == normalized_phone).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    try:
        user.hashed_password = get_password_hash(req.new_password)
        user.failed_login_attempts = 0
        user.locked_until = None
        db.delete(otp_record)
        _revoke_user_sessions(db, user, bump_token_version=True)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Mobile password reset transaction failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to reset password. Please try again."
        )

    # Best-effort confirmation email
    try:
        EmailService.send_password_changed_notification(user.email, user.full_name)
    except Exception as e:
        logger.error("Password changed notification failed (%s)", type(e).__name__)

    return AuthMessageResponse(
        success=True,
        message="Password reset successfully! You can now log in using your mobile number or email."
    )


@router.get("/me", response_model=UserResponse)
def get_me(user: User = Depends(get_current_user)):
    """Module 9: Returns verified profile details of the authenticated user."""
    return UserResponse.model_validate(user)


@router.post("/logout")
def logout(
    logout_in: Optional[LogoutRequest] = Body(default=None),
    token: Optional[str] = Depends(oauth2_scheme),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Module 9: User Logout endpoint.
    Revokes the user's active refresh token(s) and current access token.
    """
    try:
        if logout_in and logout_in.refresh_token:
            token_h = hash_token(logout_in.refresh_token)
            db.query(RefreshToken).filter(
                RefreshToken.user_id == user.id,
                RefreshToken.token_hash == token_h,
                RefreshToken.is_revoked == False,
            ).update({"is_revoked": True})
        else:
            _revoke_user_sessions(db, user, bump_token_version=False)

        _revoke_access_token_jti(db, token, user.id)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Logout session revocation transaction failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to complete logout. Please try again."
        )

    return {"message": "Successfully logged out."}
