# TravelMate AI — Security & Threat Audit

**Document Title:** Comprehensive Application Security Audit  
**Date:** November 2026  
**Standards:** OWASP Top 10 Web Application Security Risks  
**Auditor:** Senior Cybersecurity Engineer  

---

## 1. Security Architecture Summary

TravelMate AI handles user accounts, personal travel itineraries, financial expense tracking, live GPS location sharing, and emergency contacts. Security is therefore critical across all layers of the application.

```
[ Client Request ]
       |
       v
[ Rate Limiter Middleware ] ---> [ Enforces sliding window on /login, /register, /otp ]
       |
       v
[ OAuth2 Bearer Handler ] ------> [ Rejects missing/tampered JWT tokens with 401 ]
       |
       v
[ Endpoint Controller ] --------> [ Checks User Ownership (IDOR Prevention) ]
       |
       v
[ Cryptographic Layer ] --------> [ bcrypt password hashing, sha256 token hashing ]
       |
       v
[ Database (SQLAlchemy) ] ------> [ Parameterized queries prevent SQL Injection ]
```

---

## 2. Threat & Vulnerability Assessment

### 2.1 Broken Object Level Authorization / IDOR (OWASP A01:2021)
- **Previous Status:** High risk. `PATCH /trips/activity/{id}` permitted updating any activity record without verifying parent trip ownership.
- **Current Status:** **Remediated.** The query now explicitly joins `TripDay` and `Trip`, asserting `Trip.user_id == user.id`. Similarly, `PUT /budget/expenses/{id}` and `DELETE /budget/expenses/{id}` enforce `Expense.user_id == user.id`.

### 2.2 Identification and Authentication Failures (OWASP A07:2021)
- **Previous Status:** Critical risk. `deps.py` returned `demo@travelmate.ai` for all unauthenticated calls when no token was provided, effectively allowing any user to impersonate the demo account and mutate its data.
- **Current Status:** **Remediated.** The fallback has been completely removed. An unauthenticated request results in HTTP 401 Unauthorized.

### 2.3 Credential Storage & Password Policy
- **Hashing Algorithm:** `bcrypt` with salt rounds managed by passlib/bcrypt.
- **Complexity Requirements:** Minimum 8 characters, requiring at least one uppercase letter, one lowercase letter, one digit, and one special symbol (`!@#$%^&*(),.?":{}|<>`).
- **Confirmation Validation:** Confirmed matching passwords enforced on signup and password reset.

### 2.4 Brute-Force & Denial of Service Protection
- **Sliding-Window Rate Limiting:**
  - Login: Maximum 5 failed attempts per 5 minutes per identifier before temporary lockout.
  - Registration: Maximum 10 attempts per 5 minutes per client IP.
  - OTP Dispatch: Enforced 60-second cooldown between requests.
  - OTP Verification: Maximum 5 attempts per OTP code before the record is invalidated.

### 2.5 Token Lifecycle & Session Management
- **Access Tokens:** Signed with HMAC-SHA256 (`HS256`), containing subject (`user_id`), expiration (`exp`), and token type (`access`).
- **Token Hashing in Database:** Email verification tokens and password reset tokens are stored as SHA-256 hashes (`token_hash = sha256(raw_token)`). Even if the database is dumped, raw reset tokens cannot be retrieved.
- **Expiration Policies:**
  - Email Verification Link: 24 hours.
  - Password Reset Link: 15 minutes.
  - Mobile OTP: 5 minutes.
  - Single-Use Enforcement: Once consumed (`is_used = True`), tokens cannot be reused.

### 2.6 Injection Flaws (OWASP A03:2021)
- **SQL Injection:** All database operations use SQLAlchemy 2.0 ORM with parameterized statements. Raw SQL queries are restricted to administrative schema checks in `migrate.py` without user-supplied inputs.
- **XSS (Cross-Site Scripting):** React's JSX engine automatically escapes data binding expressions.

### 2.7 Sensitive Data Exposure & API Credentials
- **Zero API Key Leakage:** Frontend code does not embed server secrets. Google Maps API keys and Gemini API keys are read from environment variables or safe user inputs.
- **Repository Safety:** `.env`, `.venv`, and `travelmate.db` are strictly listed in `.gitignore` to prevent credential commits to GitHub.

### 2.8 Safety Dispatch Integrity
- **Mock Safety Mode:** Automated tests mock external SMS and telephony APIs, ensuring zero real-world accidental 112 dispatches or paid cellular charges during QA execution.
