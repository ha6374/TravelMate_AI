# TravelMate AI — Environment Setup & Configuration Guide

**Document Title:** Developer & Deployment Environment Setup  
**Date:** November 2026  
**Project Path:** `C:\Users\HARSH\travelmate-ai`  

---

## 1. Prerequisites

- **Python:** 3.10+ (Current environment uses Python 3.10.8 at `C:\Users\HARSH\travelmate-ai\venv\Scripts\python.exe`)
- **Node.js:** 20+ (with `npm`)
- **Git:** Installed and configured

---

## 2. Directory Layout & Virtual Environment

```
travelmate-ai/
├── backend/
│   ├── app/
│   ├── tests/
│   ├── .env
│   ├── .env.example
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── src/
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
├── venv/                   # Python virtual environment
├── .env.example            # Master configuration template
├── .gitignore
├── PROJECT_HANDOVER_AUDIT.md
├── FEATURE_STATUS.md
├── BUG_FIX_REPORT.md
├── TEST_REPORT.md
├── SECURITY_AUDIT.md
└── ENVIRONMENT_SETUP.md
```

---

## 3. Environment Variable Reference (`.env`)

Configure `.env` in `backend/.env` using `.env.example` as a template:

### 3.1 Core Backend Settings
```env
PROJECT_NAME="TravelMate AI"
ENVIRONMENT="development"
DEBUG=True
API_V1_STR="/api/v1"
FRONTEND_URL="http://localhost:5173"
DATABASE_URL="sqlite:///./travelmate.db"
```

### 3.2 JWT & Session Security
```env
JWT_SECRET_KEY="travelmate-ai-super-secret-production-change-me-key-32chars"
SECRET_KEY="travelmate-ai-super-secret-production-change-me-key-32chars"
ALGORITHM="HS256"
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=1440
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7
```

### 3.3 Verification & Token Lifecycles
```env
REQUIRE_EMAIL_VERIFICATION=True
EMAIL_VERIFICATION_EXPIRE_HOURS=24
PASSWORD_RESET_EXPIRE_MINUTES=15
OTP_EXPIRE_MINUTES=5
OTP_MAX_ATTEMPTS=5
OTP_RESEND_COOLDOWN_SECONDS=60
```

### 3.4 Email Provider Configuration (SMTP)
```env
# Leave empty for Development Mode (links are logged to server console)
SMTP_HOST=""
SMTP_PORT=587
SMTP_USERNAME=""
SMTP_PASSWORD=""
SMTP_FROM_EMAIL="noreply@travelmate.ai"
SMTP_FROM_NAME="TravelMate AI"
SMTP_USE_TLS=True
```
*When SMTP is not configured, the system logs verification and password reset links to the backend terminal without failing.*

### 3.5 SMS Provider Configuration
```env
# Options: "console" (Development), "twilio", "fast2sms"
SMS_PROVIDER="console"
SMS_API_KEY=""
SMS_SENDER_ID="TRVLM8"

# Optional Twilio Credentials
TWILIO_ACCOUNT_SID=""
TWILIO_AUTH_TOKEN=""
TWILIO_FROM_NUMBER=""
```
*When `SMS_PROVIDER="console"` or credentials are empty, OTPs are safely printed to the server terminal for fast local verification.*

### 3.6 External AI & Maps APIs
```env
# Optional: Google Gemini AI (https://aistudio.google.com/)
GEMINI_API_KEY=""

# Optional: Google Maps Platform (https://console.cloud.google.com/)
GOOGLE_MAPS_API_KEY=""

# Open-Meteo Weather API (Free, no key needed)
OPEN_METEO_BASE_URL="https://api.open-meteo.com/v1"
```

---

## 4. Running the Application

### 4.1 Running the Backend
From `C:\Users\HARSH\travelmate-ai\backend`:
```powershell
# Using the pre-configured virtual environment
& "..\venv\Scripts\python.exe" -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- API Base URL: `http://localhost:8000/api/v1`
- Swagger Interactive Documentation: `http://localhost:8000/docs`
- ReDoc Documentation: `http://localhost:8000/redoc`

### 4.2 Running the Frontend
From `C:\Users\HARSH\travelmate-ai\frontend`:
```powershell
npm run dev
```
- Frontend UI: `http://localhost:5173`

### 4.3 Running Tests
```powershell
# Backend Pytest Test Suite
& "..\venv\Scripts\python.exe" -m pytest "C:\Users\HARSH\travelmate-ai\backend"

# Frontend Vitest Test Suite
cd "C:\Users\HARSH\travelmate-ai\frontend"
npm run test
```

---

## 5. Demo Account Credentials

For instant testing and evaluation, the database auto-seeds a pre-verified traveler account on startup:
- **Email:** `demo@travelmate.ai`
- **Mobile Number:** `+919876543210`
- **Password:** `password123`
- **Status:** Active & Email/Phone Verified
