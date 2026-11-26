import uuid
import logging
import smtplib
from datetime import datetime, timezone, timedelta
from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.config import Settings, settings
from app.core.database import SessionLocal
from app.core.rate_limiter import rate_limiter
from app.core.security import get_password_hash, hash_token
from app.models.auth import (
    EmailVerificationToken,
    OTPVerification,
    PasswordResetToken,
    RefreshToken,
    RevokedToken,
)
from app.models.expense import Expense
from app.models.history import PhotoJournal
from app.models.trip import Trip
from app.models.user import User, UserPreference
from app.services.email_service import EmailService
from app.services.sms_service import Fast2SMSSMSProvider, TwilioSMSProvider


@pytest.fixture(autouse=True)
def clear_rate_limiter():
    rate_limiter._records.clear()
    yield
    rate_limiter._records.clear()


def _create_verified_user(prefix: str = "sec", role: str = "traveler", phone_verified: bool = True):
    uid = uuid.uuid4().hex[:8]
    email = f"{prefix}_{uid}@test.com"
    digits = str(int(uid, 16)).zfill(8)[-8:]
    phone = f"+9191{digits}"
    password = "StrongPassword123!"

    db = SessionLocal()
    try:
        user = User(
            email=email,
            hashed_password=get_password_hash(password),
            full_name=f"Test {prefix.title()}",
            phone=phone,
            role=role,
            is_active=True,
            is_verified=True,
            is_phone_verified=phone_verified,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        db.add(UserPreference(user_id=user.id))
        db.commit()
        return user.id, email, phone, password
    finally:
        db.close()


def _delete_user_by_id(user_id: int):
    db = SessionLocal()
    try:
        db.query(EmailVerificationToken).filter(EmailVerificationToken.user_id == user_id).delete()
        db.query(PasswordResetToken).filter(PasswordResetToken.user_id == user_id).delete()
        db.query(OTPVerification).filter(OTPVerification.user_id == user_id).delete()
        db.query(RefreshToken).filter(RefreshToken.user_id == user_id).delete()
        db.query(RevokedToken).filter(RevokedToken.user_id == user_id).delete()
        db.query(PhotoJournal).filter(PhotoJournal.user_id == user_id).delete()
        db.query(Expense).filter(Expense.user_id == user_id).delete()
        user = db.query(User).filter(User.id == user_id).first()
        if user:
            db.delete(user)
            db.commit()
    finally:
        db.close()


def _login(client: TestClient, identifier: str, password: str) -> dict:
    res = client.post("/api/v1/auth/login", json={
        "identifier": identifier,
        "password": password,
    })
    assert res.status_code == 200, res.text
    return res.json()


# ----------------------------------------------------------------------
# 1A. JWT Secret Security
# ----------------------------------------------------------------------

def test_jwt_secret_fails_safely_in_production_with_weak_or_placeholder(monkeypatch):
    weak_value = "travelmate-ai-super-secret-production-change-me-key-32chars"
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("JWT_SECRET_KEY", weak_value)
    monkeypatch.setenv("SECRET_KEY", weak_value)

    with pytest.raises(RuntimeError) as exc_info:
        Settings()
    assert weak_value not in str(exc_info.value)

    monkeypatch.setenv("JWT_SECRET_KEY", "short")
    monkeypatch.setenv("SECRET_KEY", "short")
    with pytest.raises(RuntimeError):
        Settings()


def test_jwt_secret_accepts_strong_key_in_production(monkeypatch):
    strong_secret = "X9k!mP2vQ8zL4nR7wT1yB6cF3hJ5dN0sA8eU2gW"
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("JWT_SECRET_KEY", strong_secret)
    cfg = Settings()
    assert cfg.SECRET_KEY == strong_secret
    assert cfg.JWT_SECRET_KEY == strong_secret
    assert cfg.is_development is False


def test_jwt_secret_uses_ephemeral_in_development_when_missing(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "development")
    monkeypatch.setenv("JWT_SECRET_KEY", "")
    monkeypatch.setenv("SECRET_KEY", "")
    cfg = Settings()
    assert len(cfg.SECRET_KEY) >= 32
    assert cfg.is_development is True


# ----------------------------------------------------------------------
# 1B. User Role Privilege Escalation
# ----------------------------------------------------------------------

def test_registration_prevents_role_privilege_escalation():
    uid = uuid.uuid4().hex[:8]
    email = f"escalate_{uid}@test.com"
    digits = str(int(uid, 16)).zfill(8)[-8:]
    phone = f"+9192{digits}"

    with TestClient(app) as client:
        res = client.post("/api/v1/auth/register", json={
            "full_name": "Privilege Tester",
            "email": email,
            "phone": phone,
            "password": "Password123!",
            "confirm_password": "Password123!",
            "accept_terms": True,
            "role": "admin",
        })
        assert res.status_code == 200, res.text

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        assert user is not None
        assert user.role == "traveler"
        user_id = user.id
    finally:
        db.close()

    _delete_user_by_id(user_id)


# ----------------------------------------------------------------------
# 1C. API Key Update Endpoint Authorization
# ----------------------------------------------------------------------

def test_api_key_update_requires_admin_and_never_exposes_keys():
    traveler_id, t_email, _, t_pw = _create_verified_user("traveler", role="traveler")
    admin_id, a_email, _, a_pw = _create_verified_user("admin", role="admin")

    orig_maps = settings.GOOGLE_MAPS_API_KEY
    orig_gemini = settings.GEMINI_API_KEY
    try:
        with TestClient(app) as client:
            # 1. Unauthenticated -> 401
            res_unauth = client.post("/api/v1/health/update-keys", json={
                "google_maps_api_key": "maps-test-123"
            })
            assert res_unauth.status_code == 401

            # 2. Traveler user -> 403
            t_tokens = _login(client, t_email, t_pw)
            res_traveler = client.post(
                "/api/v1/health/update-keys",
                json={"google_maps_api_key": "maps-test-123"},
                headers={"Authorization": f"Bearer {t_tokens['access_token']}"},
            )
            assert res_traveler.status_code == 403

            # 3. Admin user -> 200 and no key echoed back
            a_tokens = _login(client, a_email, a_pw)
            test_secret_key = "fake-maps-key-never-expose"
            res_admin = client.post(
                "/api/v1/health/update-keys",
                json={"google_maps_api_key": test_secret_key},
                headers={"Authorization": f"Bearer {a_tokens['access_token']}"},
            )
            assert res_admin.status_code == 200
            body = res_admin.json()
            assert body["google_maps_configured"] is True
            assert test_secret_key not in str(body)

            # 4. Health check never exposes key value
            health_res = client.get("/api/v1/health")
            assert health_res.status_code == 200
            assert test_secret_key not in str(health_res.json())
    finally:
        settings.GOOGLE_MAPS_API_KEY = orig_maps
        settings.GEMINI_API_KEY = orig_gemini
        _delete_user_by_id(traveler_id)
        _delete_user_by_id(admin_id)


# ----------------------------------------------------------------------
# 1D. Demo Account Security in Production
# ----------------------------------------------------------------------

def test_demo_account_not_auto_activated_in_production(monkeypatch):
    from app.api.v1.auth import ensure_demo_user

    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    assert settings.allow_demo_account is False

    db = SessionLocal()
    try:
        assert ensure_demo_user(db) is None
    finally:
        db.close()

    # Create a separate unverified demo-like check without altering real demo@travelmate.ai:
    # Verify that in production mode, login with an unverified account cannot bypass verification.
    u_id, u_email, _, u_pw = _create_verified_user("prodcheck")
    db = SessionLocal()
    try:
        u = db.query(User).filter(User.id == u_id).first()
        u.is_verified = False
        db.commit()
    finally:
        db.close()

    try:
        with TestClient(app) as client:
            res = client.post("/api/v1/auth/login", json={
                "identifier": u_email,
                "password": u_pw,
            })
            assert res.status_code == 403
    finally:
        _delete_user_by_id(u_id)


# ----------------------------------------------------------------------
# 2. Cross-User Authorization Vulnerabilities (IDOR)
# ----------------------------------------------------------------------

def test_cross_user_trip_budget_expense_and_photo_isolation():
    u1_id, u1_email, _, u1_pw = _create_verified_user("owner")
    u2_id, u2_email, _, u2_pw = _create_verified_user("intruder")

    try:
        with TestClient(app) as client:
            h1 = {"Authorization": f"Bearer {_login(client, u1_email, u1_pw)['access_token']}"}
            h2 = {"Authorization": f"Bearer {_login(client, u2_email, u2_pw)['access_token']}"}

            # User 1 saves a trip
            trip_res = client.post("/api/v1/trips/save", json={
                "destination": "Udaipur, Rajasthan",
                "start_date": "2026-12-10",
                "end_date": "2026-12-12",
                "estimated_total_cost": 18000,
                "party_type": "solo",
                "group_size": 1,
                "days": []
            }, headers=h1)
            assert trip_res.status_code == 200
            trip_id = trip_res.json()["id"]

            # User 2 tries creating an expense with User 1's trip_id -> 403
            exp_hack = client.post("/api/v1/budget/expenses", json={
                "trip_id": trip_id,
                "category": "food",
                "amount": 250.0,
                "description": "Unauthorized expense",
                "date": "2026-12-10"
            }, headers=h2)
            assert exp_hack.status_code == 403

            # User 2 tries accessing budget summary for User 1's trip -> 403
            sum_hack = client.get(f"/api/v1/budget/summary?trip_id={trip_id}", headers=h2)
            assert sum_hack.status_code == 403

            # User 2 tries listing expenses for User 1's trip -> 403
            list_hack = client.get(f"/api/v1/budget/expenses?trip_id={trip_id}", headers=h2)
            assert list_hack.status_code == 403

            # User 2 tries adding photo journal linked to User 1's trip -> 403
            photo_hack = client.post("/api/v1/after-travel/photos", json={
                "trip_id": trip_id,
                "caption": "Intruder photo",
                "image_url": "https://example.com/photo.jpg"
            }, headers=h2)
            assert photo_hack.status_code == 403

            # User 2 tries reading photo journal or summary for User 1's trip -> 403
            photos_get_hack = client.get(f"/api/v1/after-travel/photos?trip_id={trip_id}", headers=h2)
            assert photos_get_hack.status_code == 403

            after_sum_hack = client.get(f"/api/v1/after-travel/summary/{trip_id}", headers=h2)
            assert after_sum_hack.status_code == 403

            # User 2 tries reading or deleting User 1's trip -> 403
            trip_get_hack = client.get(f"/api/v1/trips/{trip_id}", headers=h2)
            assert trip_get_hack.status_code == 403
            trip_del_hack = client.delete(f"/api/v1/trips/{trip_id}", headers=h2)
            assert trip_del_hack.status_code == 403

            # Nonexistent trip_id -> 404
            assert client.get("/api/v1/budget/summary?trip_id=99999999", headers=h1).status_code == 404
            assert client.get("/api/v1/after-travel/summary/99999999", headers=h1).status_code == 404

            # Verify no orphaned intruder expense or photo was saved
            db = SessionLocal()
            try:
                assert db.query(Expense).filter(Expense.trip_id == trip_id, Expense.user_id == u2_id).count() == 0
                assert db.query(PhotoJournal).filter(PhotoJournal.trip_id == trip_id, PhotoJournal.user_id == u2_id).count() == 0
            finally:
                db.close()
    finally:
        _delete_user_by_id(u1_id)
        _delete_user_by_id(u2_id)


# ----------------------------------------------------------------------
# 3. Authentication Lifecycle: Refresh Token, Logout, Password Reset
# ----------------------------------------------------------------------

def test_refresh_token_persistence_rotation_expiration_and_reuse_detection():
    u_id, email, _, pw = _create_verified_user("refresh")

    try:
        with TestClient(app) as client:
            login_data = _login(client, email, pw)
            rt1 = login_data["refresh_token"]
            assert rt1 is not None

            # Verify persisted in DB
            db = SessionLocal()
            try:
                rec1 = db.query(RefreshToken).filter(RefreshToken.token_hash == hash_token(rt1)).first()
                assert rec1 is not None
                assert rec1.is_revoked is False
            finally:
                db.close()

            # Rotate refresh token
            ref_res = client.post("/api/v1/auth/refresh", json={"refresh_token": rt1})
            assert ref_res.status_code == 200, ref_res.text
            ref_data = ref_res.json()
            rt2 = ref_data["refresh_token"]
            assert rt2 != rt1

            # Old token rt1 is now revoked; replaying rt1 must fail AND revoke rt2!
            replay_res = client.post("/api/v1/auth/refresh", json={"refresh_token": rt1})
            assert replay_res.status_code == 401

            after_replay = client.post("/api/v1/auth/refresh", json={"refresh_token": rt2})
            assert after_replay.status_code == 401

            # Fresh login and test expired refresh token
            login_data2 = _login(client, email, pw)
            rt3 = login_data2["refresh_token"]
            db = SessionLocal()
            try:
                rec3 = db.query(RefreshToken).filter(RefreshToken.token_hash == hash_token(rt3)).first()
                rec3.expires_at = datetime.now(timezone.utc) - timedelta(minutes=5)
                db.commit()
            finally:
                db.close()

            exp_res = client.post("/api/v1/auth/refresh", json={"refresh_token": rt3})
            assert exp_res.status_code == 401
    finally:
        _delete_user_by_id(u_id)


def test_logout_revokes_active_refresh_and_access_tokens():
    u_id, email, _, pw = _create_verified_user("logout")

    try:
        with TestClient(app) as client:
            tokens = _login(client, email, pw)
            at = tokens["access_token"]
            rt = tokens["refresh_token"]

            logout_res = client.post(
                "/api/v1/auth/logout",
                headers={"Authorization": f"Bearer {at}"},
            )
            assert logout_res.status_code == 200

            # Revoked access token rejected
            me_res = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {at}"})
            assert me_res.status_code == 401

            # Revoked refresh token rejected
            ref_res = client.post("/api/v1/auth/refresh", json={"refresh_token": rt})
            assert ref_res.status_code == 401
    finally:
        _delete_user_by_id(u_id)


def test_password_reset_invalidates_existing_sessions():
    u_id, email, phone, pw = _create_verified_user("pwreset")

    try:
        with TestClient(app) as client:
            # Session 1 via Email reset
            tokens1 = _login(client, email, pw)
            at1 = tokens1["access_token"]
            rt1 = tokens1["refresh_token"]

            fp_res = client.post("/api/v1/auth/forgot-password/email", json={"email": email})
            assert fp_res.status_code == 200
            raw_reset_token = fp_res.json()["dev_info"]["token"]

            new_pw1 = "ResetEmailPass123!"
            reset_res = client.post("/api/v1/auth/reset-password/email", json={
                "token": raw_reset_token,
                "new_password": new_pw1,
                "confirm_password": new_pw1,
            })
            assert reset_res.status_code == 200

            # Old access and refresh tokens from before email reset must be rejected
            assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {at1}"}).status_code == 401
            assert client.post("/api/v1/auth/refresh", json={"refresh_token": rt1}).status_code == 401

            # Session 2 via Mobile OTP reset
            tokens2 = _login(client, email, new_pw1)
            at2 = tokens2["access_token"]
            rt2 = tokens2["refresh_token"]

            otp_req = client.post("/api/v1/auth/forgot-password/mobile", json={"phone": phone})
            assert otp_req.status_code == 200
            otp = otp_req.json()["dev_info"]["otp"]

            verify_res = client.post("/api/v1/auth/verify-otp", json={"phone": phone, "otp": otp})
            assert verify_res.status_code == 200
            mobile_reset_token = verify_res.json()["reset_token"]

            new_pw2 = "ResetMobilePass456!"
            m_reset_res = client.post("/api/v1/auth/reset-password/mobile", json={
                "phone": phone,
                "reset_token": mobile_reset_token,
                "new_password": new_pw2,
                "confirm_password": new_pw2,
            })
            assert m_reset_res.status_code == 200

            # Old access and refresh tokens from before mobile reset must be rejected
            assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {at2}"}).status_code == 401
            assert client.post("/api/v1/auth/refresh", json={"refresh_token": rt2}).status_code == 401
    finally:
        _delete_user_by_id(u_id)


# ----------------------------------------------------------------------
# 4. Backend Validation
# ----------------------------------------------------------------------

def test_validation_budget_expense_review_group_and_phone():
    u1_id, u1_email, u1_phone, u1_pw = _create_verified_user("val1", phone_verified=True)
    u2_id, u2_email, u2_phone, u2_pw = _create_verified_user("val2", phone_verified=True)

    try:
        with TestClient(app) as client:
            h1 = {"Authorization": f"Bearer {_login(client, u1_email, u1_pw)['access_token']}"}

            # Invalid expense amounts
            for bad_amount in (0, -50.0):
                res = client.post("/api/v1/budget/expenses", json={
                    "category": "food",
                    "amount": bad_amount,
                    "description": "Invalid",
                    "date": "2026-12-01"
                }, headers=h1)
                assert res.status_code == 422

            # Invalid review ratings
            for bad_rating in (0, 0.5, 5.1, 6):
                res = client.post("/api/v1/after-travel/reviews", json={
                    "place_name": "Amber Fort",
                    "rating": bad_rating,
                    "comment": "Test"
                }, headers=h1)
                assert res.status_code == 422

            # Invalid trip budget and group size on /trips/generate and /trips/save
            res_bad_budget = client.post("/api/v1/trips/generate", json={
                "destination": "Goa",
                "start_date": "2026-12-01",
                "end_date": "2026-12-03",
                "budget": 0,
                "group_size": 1
            }, headers=h1)
            assert res_bad_budget.status_code == 422

            res_bad_group = client.post("/api/v1/trips/generate", json={
                "destination": "Goa",
                "start_date": "2026-12-01",
                "end_date": "2026-12-03",
                "budget": 10000,
                "group_size": 0
            }, headers=h1)
            assert res_bad_group.status_code == 422

            res_save_bad_budget = client.post("/api/v1/trips/save", json={
                "destination": "Goa",
                "estimated_total_cost": -100,
                "group_size": 1,
                "days": []
            }, headers=h1)
            assert res_save_bad_budget.status_code == 422

            res_save_bad_group = client.post("/api/v1/trips/save", json={
                "destination": "Goa",
                "estimated_total_cost": 10000,
                "group_size": 0,
                "days": []
            }, headers=h1)
            assert res_save_bad_group.status_code == 422

            # Phone update validation: invalid phone rejected
            res_invalid_phone = client.put("/api/v1/users/profile", json={
                "phone": "12345"
            }, headers=h1)
            assert res_invalid_phone.status_code in (400, 422)

            # Duplicate phone belonging to User 2 rejected
            res_dup_phone = client.put("/api/v1/users/profile", json={
                "phone": u2_phone
            }, headers=h1)
            assert res_dup_phone.status_code == 400

            # Valid phone update normalizes and resets is_phone_verified to False
            new_raw_phone = "9899887766"
            # Ensure unique if needed
            res_ok_phone = client.put("/api/v1/users/profile", json={
                "phone": new_raw_phone
            }, headers=h1)
            assert res_ok_phone.status_code == 200, res_ok_phone.text
            profile = res_ok_phone.json()
            assert profile["phone"] == f"+91{new_raw_phone}"
            assert profile["is_phone_verified"] is False
    finally:
        _delete_user_by_id(u1_id)
        _delete_user_by_id(u2_id)


# ----------------------------------------------------------------------
# 5. Error Handling for Email and SMS Dispatch
# ----------------------------------------------------------------------

def test_email_dispatch_failure_handled_safely_and_preserves_db_records(monkeypatch, caplog):
    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.example.com")
    monkeypatch.setattr(settings, "SMTP_USERNAME", "smtp_user")
    monkeypatch.setattr(settings, "SMTP_PASSWORD", "super-secret-smtp-pw")

    uid = uuid.uuid4().hex[:8]
    email = f"smtpfail_{uid}@test.com"
    digits = str(int(uid, 16)).zfill(8)[-8:]
    phone = f"+9193{digits}"
    user_id = None

    try:
        with caplog.at_level(logging.ERROR):
            with patch("app.services.email_service.smtplib.SMTP", side_effect=smtplib.SMTPConnectError(421, b"Service unavailable")):
                with TestClient(app) as client:
                    # 1. Registration preserves user & verification token, does not crash, and does not claim sent
                    reg_res = client.post("/api/v1/auth/register", json={
                        "full_name": "SMTP Fail User",
                        "email": email,
                        "phone": phone,
                        "password": "Password123!",
                        "confirm_password": "Password123!",
                        "accept_terms": True,
                    })
                    assert reg_res.status_code == 200
                    reg_body = reg_res.json()
                    assert reg_body["delivered"] is False
                    assert "could not deliver" in reg_body["message"].lower()

                    db = SessionLocal()
                    try:
                        user = db.query(User).filter(User.email == email).first()
                        assert user is not None
                        user_id = user.id
                        assert db.query(EmailVerificationToken).filter(
                            EmailVerificationToken.user_id == user_id,
                            EmailVerificationToken.is_used == False,
                        ).count() >= 1
                    finally:
                        db.close()

                    # 2. Forgot password via email preserves reset token and returns 503 (never 500 or false 200)
                    fp_res = client.post("/api/v1/auth/forgot-password/email", json={"email": email})
                    assert fp_res.status_code == 503

                    db = SessionLocal()
                    try:
                        assert db.query(PasswordResetToken).filter(
                            PasswordResetToken.user_id == user_id,
                            PasswordResetToken.is_used == False,
                        ).count() >= 1
                    finally:
                        db.close()

        assert "super-secret-smtp-pw" not in caplog.text
    finally:
        if user_id is not None:
            _delete_user_by_id(user_id)


@pytest.mark.asyncio
async def test_sms_provider_failures_handled_safely_without_leaking_secrets_or_otp(monkeypatch, caplog):
    monkeypatch.setattr(settings, "TWILIO_ACCOUNT_SID", "AC_TEST_SID")
    monkeypatch.setattr(settings, "TWILIO_AUTH_TOKEN", "TWILIO_SECRET_TOKEN_XYZ")
    monkeypatch.setattr(settings, "TWILIO_FROM_NUMBER", "+15005550006")
    monkeypatch.setattr(settings, "SMS_API_KEY", "FAST2SMS_SECRET_KEY_XYZ")

    test_otp = "482913"

    with caplog.at_level(logging.INFO):
        # 1. Twilio HTTP 500 failure
        mock_response = MagicMock()
        mock_response.status_code = 500
        mock_response.text = "Internal Error"
        with patch("app.services.sms_service.httpx.AsyncClient.post", new=AsyncMock(return_value=mock_response)):
            res_twilio = await TwilioSMSProvider().send_otp("+919876543210", test_otp)
            assert res_twilio["delivered"] is False
            assert res_twilio["is_dev_mode"] is False

        # 2. Fast2SMS network timeout
        with patch("app.services.sms_service.httpx.AsyncClient.post", new=AsyncMock(side_effect=httpx.TimeoutException("timeout"))):
            res_fast = await Fast2SMSSMSProvider().send_otp("+919876543210", test_otp)
            assert res_fast["delivered"] is False
            assert res_fast["is_dev_mode"] is False

    assert "TWILIO_SECRET_TOKEN_XYZ" not in caplog.text
    assert "FAST2SMS_SECRET_KEY_XYZ" not in caplog.text
    assert test_otp not in caplog.text


def test_forgot_password_mobile_sms_failure_preserves_otp_record_and_returns_503():
    u_id, _, phone, _ = _create_verified_user("smsfail")

    try:
        with patch("app.api.v1.auth.sms_provider_instance.send_otp", new=AsyncMock(return_value={
            "delivered": False,
            "is_dev_mode": False,
            "provider": "twilio",
            "error": "SMS gateway down"
        })):
            with TestClient(app) as client:
                res = client.post("/api/v1/auth/forgot-password/mobile", json={"phone": phone})
                assert res.status_code == 503

        db = SessionLocal()
        try:
            otp_rec = db.query(OTPVerification).filter(OTPVerification.user_id == u_id).first()
            assert otp_rec is not None
        finally:
            db.close()
    finally:
        _delete_user_by_id(u_id)
