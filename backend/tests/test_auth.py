import pytest
from datetime import datetime, timezone, timedelta
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import SessionLocal
from app.models.user import User
from app.models.auth import EmailVerificationToken, PasswordResetToken, OTPVerification
from app.core.security import get_password_hash, hash_token
from app.core.rate_limiter import rate_limiter

@pytest.fixture(autouse=True)
def clear_rate_limiter():
    """Reset rate limiter state before each test to ensure test isolation."""
    rate_limiter._records.clear()
    yield
    rate_limiter._records.clear()

def test_auth_bypass_prevention():
    """
    VULN-01 Verification:
    Asserts that unauthenticated requests to protected endpoints return 401 Unauthorized
    and do NOT fall back to demo@travelmate.ai.
    """
    with TestClient(app) as client:
        # 1. No token provided
        res = client.get("/api/v1/auth/me")
        assert res.status_code == 401
        assert "detail" in res.json()

        # 2. Invalid / corrupted Bearer token
        res_invalid = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": "Bearer completely-invalid-jwt-token"}
        )
        assert res_invalid.status_code == 401

def test_demo_user_login():
    """Verifies default seeded demo user credentials and profile loading."""
    with TestClient(app) as client:
        login_res = client.post("/api/v1/auth/login", json={
            "identifier": "demo@travelmate.ai",
            "password": "password123"
        })
        assert login_res.status_code == 200
        token_data = login_res.json()
        assert "access_token" in token_data
        assert token_data["token_type"] == "bearer"
        assert token_data["user"]["email"] == "demo@travelmate.ai"

        # Verify access to /me with returned token
        me_res = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token_data['access_token']}"}
        )
        assert me_res.status_code == 200
        assert me_res.json()["email"] == "demo@travelmate.ai"
        assert me_res.json()["is_verified"] is True

def test_login_with_indian_mobile_number():
    """Module 9: Dual-identifier login using verified Indian mobile number."""
    with TestClient(app) as client:
        # Login with +91 format
        login_res = client.post("/api/v1/auth/login", json={
            "identifier": "+919876543210",
            "password": "password123"
        })
        assert login_res.status_code == 200
        assert "access_token" in login_res.json()

        # Login with 10-digit format without +91 prefix
        login_res_clean = client.post("/api/v1/auth/login", json={
            "identifier": "9876543210",
            "password": "password123"
        })
        assert login_res_clean.status_code == 200
        assert "access_token" in login_res_clean.json()

def test_login_invalid_credentials():
    """Module 9: Asserts 401 Unauthorized for bad passwords and unknown users."""
    with TestClient(app) as client:
        # Wrong password for existing user
        res_bad_pw = client.post("/api/v1/auth/login", json={
            "identifier": "demo@travelmate.ai",
            "password": "wrongpassword999!"
        })
        assert res_bad_pw.status_code == 401

        # Unknown user
        res_unknown = client.post("/api/v1/auth/login", json={
            "identifier": "nonexistent_traveler_999@travelmate.ai",
            "password": "password123"
        })
        assert res_unknown.status_code == 401

def test_user_registration_validation_rules():
    """Module 9: Asserts input validation on registration."""
    with TestClient(app) as client:
        # 1. Mismatched passwords
        res_mismatch = client.post("/api/v1/auth/register", json={
            "full_name": "Test Traveler",
            "email": "mismatch@example.com",
            "phone": "+919123456780",
            "password": "Password123!",
            "confirm_password": "DifferentPassword123!",
            "accept_terms": True
        })
        assert res_mismatch.status_code == 400
        assert "match" in res_mismatch.json()["detail"].lower()

        # 2. Weak password (no special char)
        res_weak = client.post("/api/v1/auth/register", json={
            "full_name": "Test Traveler",
            "email": "weak@example.com",
            "phone": "+919123456780",
            "password": "weakpassword123",
            "confirm_password": "weakpassword123",
            "accept_terms": True
        })
        assert res_weak.status_code == 400

        # 3. Invalid Indian mobile number format
        res_invalid_phone = client.post("/api/v1/auth/register", json={
            "full_name": "Test Traveler",
            "email": "badphone@example.com",
            "phone": "12345",
            "password": "Password123!",
            "confirm_password": "Password123!",
            "accept_terms": True
        })
        assert res_invalid_phone.status_code == 400
        assert "indian mobile" in res_invalid_phone.json()["detail"].lower()

        # 4. Terms unaccepted
        res_terms = client.post("/api/v1/auth/register", json={
            "full_name": "Test Traveler",
            "email": "noterms@example.com",
            "phone": "+919123456780",
            "password": "Password123!",
            "confirm_password": "Password123!",
            "accept_terms": False
        })
        assert res_terms.status_code == 400

def test_registration_and_email_verification_workflow():
    """
    Module 9: Full registration lifecycle:
    1. Register new user.
    2. Attempt login before verification (rejected).
    3. Verify email with token.
    4. Login successfully after verification.
    """
    unique_email = f"traveler_{int(datetime.now().timestamp())}@test.com"
    unique_phone = f"+9198{str(int(datetime.now().timestamp()))[-8:]}"

    with TestClient(app) as client:
        # Step 1: Register
        reg_res = client.post("/api/v1/auth/register", json={
            "full_name": "Priya Sharma",
            "email": unique_email,
            "phone": unique_phone,
            "password": "SecurePassword123!",
            "confirm_password": "SecurePassword123!",
            "accept_terms": True
        })
        assert reg_res.status_code == 200
        reg_data = reg_res.json()
        assert reg_data["success"] is True
        assert reg_data["requires_verification"] is True
        token = reg_data["dev_info"]["token"]
        assert token is not None

        # Step 2: Attempt login prior to email verification
        pre_login = client.post("/api/v1/auth/login", json={
            "identifier": unique_email,
            "password": "SecurePassword123!"
        })
        assert pre_login.status_code == 403
        assert "verify your email" in pre_login.json()["detail"].lower()

        # Step 3: Resend verification test (generates a new token and invalidates old)
        resend_res = client.post("/api/v1/auth/resend-verification", json={"email": unique_email})
        assert resend_res.status_code == 200
        new_token = resend_res.json()["dev_info"]["token"]
        assert new_token is not None

        # Old token must now be rejected because resend invalidated it
        verify_old = client.get(f"/api/v1/auth/verify-email?token={token}")
        assert verify_old.status_code == 400

        # Step 4: Verify Email Link with the active new token
        verify_res = client.get(f"/api/v1/auth/verify-email?token={new_token}")
        assert verify_res.status_code == 200
        assert verify_res.json()["success"] is True

        # Re-using the same token must fail
        verify_again = client.get(f"/api/v1/auth/verify-email?token={new_token}")
        assert verify_again.status_code == 400

        # Step 5: Successful login after verification
        post_login = client.post("/api/v1/auth/login", json={
            "identifier": unique_email,
            "password": "SecurePassword123!"
        })
        assert post_login.status_code == 200
        assert "access_token" in post_login.json()
        assert post_login.json()["user"]["is_verified"] is True

def test_forgot_password_and_reset_via_email():
    """Module 9: Email-based password recovery workflow."""
    unique_email = f"recovery_email_{int(datetime.now().timestamp())}@test.com"
    unique_phone = f"+9197{str(int(datetime.now().timestamp()))[-8:]}"

    with TestClient(app) as client:
        # Create user
        reg_res = client.post("/api/v1/auth/register", json={
            "full_name": "Aarav Patel",
            "email": unique_email,
            "phone": unique_phone,
            "password": "OldPassword123!",
            "confirm_password": "OldPassword123!",
            "accept_terms": True
        })
        assert reg_res.status_code == 200
        token = reg_data_token = reg_res.json()["dev_info"]["token"]
        # Verify account
        client.get(f"/api/v1/auth/verify-email?token={token}")

        # Request Password Reset via Email
        fp_res = client.post("/api/v1/auth/forgot-password/email", json={"email": unique_email})
        assert fp_res.status_code == 200

        # Retrieve reset token from database
        db = SessionLocal()
        user = db.query(User).filter(User.email == unique_email).first()
        reset_token_record = db.query(PasswordResetToken).filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.is_used == False
        ).order_by(PasswordResetToken.created_at.desc()).first()
        db.close()
        assert reset_token_record is not None

        # Reset Password using raw token generated in dev mode
        dev_info = fp_res.json().get("dev_info")
        raw_reset_token = dev_info["token"] if dev_info else None
        assert raw_reset_token is not None

        reset_res = client.post("/api/v1/auth/reset-password/email", json={
            "token": raw_reset_token,
            "new_password": "NewSecurePassword456!",
            "confirm_password": "NewSecurePassword456!"
        })
        assert reset_res.status_code == 200

        # Login with old password fails
        bad_login = client.post("/api/v1/auth/login", json={
            "identifier": unique_email,
            "password": "OldPassword123!"
        })
        assert bad_login.status_code == 401

        # Login with new password succeeds
        good_login = client.post("/api/v1/auth/login", json={
            "identifier": unique_email,
            "password": "NewSecurePassword456!"
        })
        assert good_login.status_code == 200
        assert "access_token" in good_login.json()

def test_forgot_password_and_reset_via_mobile_otp():
    """Module 9: Mobile OTP-based password recovery workflow."""
    unique_email = f"recovery_otp_{int(datetime.now().timestamp())}@test.com"
    unique_phone = f"+9196{str(int(datetime.now().timestamp()))[-8:]}"

    with TestClient(app) as client:
        # Create and verify user
        reg_res = client.post("/api/v1/auth/register", json={
            "full_name": "Ananya Roy",
            "email": unique_email,
            "phone": unique_phone,
            "password": "OriginalPassword123!",
            "confirm_password": "OriginalPassword123!",
            "accept_terms": True
        })
        assert reg_res.status_code == 200
        client.get(f"/api/v1/auth/verify-email?token={reg_res.json()['dev_info']['token']}")

        # Request OTP
        otp_req_res = client.post("/api/v1/auth/forgot-password/mobile", json={"phone": unique_phone})
        assert otp_req_res.status_code == 200
        dev_info = otp_req_res.json().get("dev_info")
        assert dev_info is not None
        otp_code = dev_info["otp"]

        # 1. Test incorrect OTP attempt
        bad_otp_res = client.post("/api/v1/auth/verify-otp", json={
            "phone": unique_phone,
            "otp": "000000"
        })
        assert bad_otp_res.status_code == 400
        assert "invalid otp" in bad_otp_res.json()["detail"].lower()

        # 2. Test correct OTP verification
        good_otp_res = client.post("/api/v1/auth/verify-otp", json={
            "phone": unique_phone,
            "otp": otp_code
        })
        assert good_otp_res.status_code == 200
        reset_token = good_otp_res.json().get("reset_token")
        assert reset_token is not None

        # 3. Reset password using mobile reset token
        reset_pw_res = client.post("/api/v1/auth/reset-password/mobile", json={
            "phone": unique_phone,
            "reset_token": reset_token,
            "new_password": "NewMobilePassword789!",
            "confirm_password": "NewMobilePassword789!"
        })
        assert reset_pw_res.status_code == 200

        # 4. Verify login with new password using phone
        login_new = client.post("/api/v1/auth/login", json={
            "identifier": unique_phone,
            "password": "NewMobilePassword789!"
        })
        assert login_new.status_code == 200
        assert "access_token" in login_new.json()

def test_expense_update_and_ownership_enforcement():
    """
    Module 7 & Security Audit:
    Asserts that users can edit their own expenses via PUT /budget/expenses/{id},
    but are prevented from updating or deleting other users' expenses (IDOR prevention).
    """
    with TestClient(app) as client:
        # User 1: Demo User
        login_u1 = client.post("/api/v1/auth/login", json={
            "identifier": "demo@travelmate.ai",
            "password": "password123"
        })
        token_u1 = login_u1.json()["access_token"]
        headers_u1 = {"Authorization": f"Bearer {token_u1}"}

        # Create expense as User 1
        exp_res = client.post("/api/v1/budget/expenses", json={
            "category": "food",
            "amount": 450.0,
            "currency": "INR",
            "description": "Lunch at Cafe Lotus",
            "date": "2026-11-17",
            "payment_method": "upi"
        }, headers=headers_u1)
        assert exp_res.status_code == 200
        expense_id = exp_res.json()["id"]

        # Update expense as User 1 (Owner) -> SUCCESS
        update_res = client.put(f"/api/v1/budget/expenses/{expense_id}", json={
            "amount": 550.0,
            "description": "Lunch at Cafe Lotus with dessert"
        }, headers=headers_u1)
        assert update_res.status_code == 200
        assert update_res.json()["amount"] == 550.0
        assert update_res.json()["description"] == "Lunch at Cafe Lotus with dessert"

        # Register and login as User 2 (Attacker/Different User)
        u2_email = f"attacker_{int(datetime.now().timestamp())}@test.com"
        u2_phone = f"+9195{str(int(datetime.now().timestamp()))[-8:]}"
        client.post("/api/v1/auth/register", json={
            "full_name": "Second User",
            "email": u2_email,
            "phone": u2_phone,
            "password": "Password123!",
            "confirm_password": "Password123!",
            "accept_terms": True
        })
        # Verify and login
        db = SessionLocal()
        user2 = db.query(User).filter(User.email == u2_email).first()
        user2.is_verified = True
        db.commit()
        db.close()

        login_u2 = client.post("/api/v1/auth/login", json={
            "identifier": u2_email,
            "password": "Password123!"
        })
        token_u2 = login_u2.json()["access_token"]
        headers_u2 = {"Authorization": f"Bearer {token_u2}"}

        # User 2 tries to update User 1's expense -> MUST FAIL (404/Unauthorized)
        hacked_put = client.put(f"/api/v1/budget/expenses/{expense_id}", json={
            "amount": 99999.0,
            "description": "Unauthorized tamper"
        }, headers=headers_u2)
        assert hacked_put.status_code == 404

        # User 2 tries to delete User 1's expense -> MUST FAIL (404/Unauthorized)
        hacked_del = client.delete(f"/api/v1/budget/expenses/{expense_id}", headers=headers_u2)
        assert hacked_del.status_code == 404

        # Clean up User 1's expense
        clean_del = client.delete(f"/api/v1/budget/expenses/{expense_id}", headers=headers_u1)
        assert clean_del.status_code == 200

def test_trip_activity_idor_protection():
    """
    Module 1 & VULN-02 Verification:
    Asserts that PATCH /trips/activity/{id} requires trip ownership.
    """
    with TestClient(app) as client:
        # Owner User 1: Demo
        login_u1 = client.post("/api/v1/auth/login", json={
            "identifier": "demo@travelmate.ai",
            "password": "password123"
        })
        headers_u1 = {"Authorization": f"Bearer {login_u1.json()['access_token']}"}

        # Save a trip for User 1
        trip_res = client.post("/api/v1/trips/save", json={
            "title": "Goa Beach Trip",
            "destination": "Goa, India",
            "start_date": "2026-12-01",
            "end_date": "2026-12-01",
            "budget": 25000,
            "budget_currency": "INR",
            "party_type": "solo",
            "travel_style": "balanced",
            "days": [
                {
                    "day_number": 1,
                    "date": "2026-12-01",
                    "title": "Arrival & Beach Walk",
                    "activities": [
                        {
                            "title": "Calangute Beach Stroll",
                            "time_slot": "morning",
                            "estimated_cost": 0
                        }
                    ]
                }
            ]
        }, headers=headers_u1)
        assert trip_res.status_code == 200
        trip_data = trip_res.json()
        activity_id = trip_data["days"][0]["activities"][0]["id"]

        # Owner updates activity -> SUCCESS
        patch_owner = client.patch(f"/api/v1/trips/activity/{activity_id}", json={
            "title": "Calangute Beach Walk & Fresh Coconut Water"
        }, headers=headers_u1)
        assert patch_owner.status_code == 200
        assert patch_owner.json()["title"] == "Calangute Beach Walk & Fresh Coconut Water"

        # Create User 2
        u2_email = f"trip_attacker_{int(datetime.now().timestamp())}@test.com"
        u2_phone = f"+9194{str(int(datetime.now().timestamp()))[-8:]}"
        client.post("/api/v1/auth/register", json={
            "full_name": "Second Traveler",
            "email": u2_email,
            "phone": u2_phone,
            "password": "Password123!",
            "confirm_password": "Password123!",
            "accept_terms": True
        })
        db = SessionLocal()
        u2 = db.query(User).filter(User.email == u2_email).first()
        u2.is_verified = True
        db.commit()
        db.close()

        login_u2 = client.post("/api/v1/auth/login", json={
            "identifier": u2_email,
            "password": "Password123!"
        })
        headers_u2 = {"Authorization": f"Bearer {login_u2.json()['access_token']}"}

        # User 2 attempts IDOR modification on User 1's activity -> MUST FAIL (404/Unauthorized)
        patch_attacker = client.patch(f"/api/v1/trips/activity/{activity_id}", json={
            "title": "Compromised Activity Name"
        }, headers=headers_u2)
        assert patch_attacker.status_code == 404

        # Clean up trip
        client.delete(f"/api/v1/trips/{trip_data['id']}", headers=headers_u1)

def test_rate_limiter_blocks_excessive_attempts():
    """Module 9 & VULN-03: Asserts sliding-window rate limit triggers HTTP 429."""
    key = "test_rate_limit_key"
    max_attempts = 3
    window_seconds = 60

    # 3 allowed attempts
    for _ in range(max_attempts):
        rate_limiter.enforce(key, max_attempts=max_attempts, window_seconds=window_seconds)

    # 4th attempt must raise HTTP 429
    with pytest.raises(Exception) as excinfo:
        rate_limiter.enforce(key, max_attempts=max_attempts, window_seconds=window_seconds)
    assert "429" in str(excinfo.value) or "Too many" in str(excinfo.value)

def test_logout():
    """Module 9: Asserts logout endpoint behaves correctly for unauthenticated and authenticated requests."""
    with TestClient(app) as client:
        # Unauthenticated request without token -> 401
        res_unauth = client.post("/api/v1/auth/logout")
        assert res_unauth.status_code == 401

        # Authenticated logout with valid demo token -> 200
        login_res = client.post("/api/v1/auth/login", json={
            "identifier": "demo@travelmate.ai",
            "password": "password123"
        })
        token = login_res.json()["access_token"]
        res_auth = client.post(
            "/api/v1/auth/logout",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert res_auth.status_code == 200
        assert "message" in res_auth.json()
