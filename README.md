# TravelMate AI — Explore Smarter. Travel Better.

> **AI-Assisted Travel Planning and Management Platform**
> *Full-Stack Travel Platform with 107 planned features at different implementation stages*

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19.x-61DAFB.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-38B2AC.svg)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-Verification%20Pending-yellow.svg)](https://pytest.org/)
[![Features](https://img.shields.io/badge/Features-107%20Planned-blue.svg)](./FEATURE_STATUS.md)

---

## 🧭 Product Vision & Architecture

**TravelMate AI** is an India-focused travel planning and management application. It includes trip planning, location discovery, weather information, expense management, safety information, user accounts, and post-travel journaling. The 107 listed features have different implementation and verification statuses.

### Master Color Palette
- **Navy**: `#10243A` (Primary Anchor & Header Surfaces)
- **Blue**: `#2563EB` (Action Highlights & Accents)
- **Teal**: `#14B8A6` (Success, Safety & Nature Indicators)
- **Background**: `#F7F9FC` (Day Theme) / `#0A0F1D` (Night Theme)
- **White**: `#FFFFFF` (Surface Cards & Elements)

```mermaid
graph TD
    User["Traveler (Browser / Mobile Web)"]

    subgraph Frontend ["React 19 + TypeScript + Tailwind CSS"]
        UI["Navigation & 11 Page Modules"]
        MapEngine["MapViewer (Google Maps JS + Open Coordinates Fallback)"]
        SpeechEngine["Browser Web Speech API (STT & TTS)"]
        GeoEngine["Browser Geolocation (GPS)"]
        Store["Zustand State & TanStack Query"]
    end

    subgraph Backend ["FastAPI REST Service (/api/v1)"]
        AuthModule["JWT Security & Auth Guard"]
        TripModule["AI Trip Planner & Modifier"]
        RouteModule["Route & Multi-Transport Engine"]
        BudgetModule["Budget Tracker & Expense Analyzer"]
        SafetyModule["Safety Hub and Emergency Information"]
        DiscoveryModule["Google Places Integration"]
        WeatherModule["Open-Meteo Weather Service"]
        MemoryModule["After-Travel & Photo Journal"]
    end

    subgraph External ["Free & Open Providers (Zero Paid Subscriptions)"]
        GeminiAI["Google Gemini API (Configured Model)"]
        GoogleMaps["Google Maps Platform (Places / Routes / Maps JS)"]
        OpenMeteo["Open-Meteo Meteorological API (100% Free)"]
        LocalDB[("SQLite (Default) / PostgreSQL via SQLAlchemy")]
    end

    User --> UI
    UI --> Store
    Store --> Backend
    UI --> MapEngine
    UI --> SpeechEngine
    UI --> GeoEngine

    Backend --> LocalDB
    Backend --> GeminiAI
    Backend --> GoogleMaps
    Backend --> OpenMeteo
```

---

## ⚡ 11 Modules Overview (107 Planned Features)

| Module | Features Count | Primary Capabilities |
|---|:---:|---|
| **Module 1: AI Trip Planner** | 10 | AI Day-wise planner, budget ceilings, party compositions (solo, family, group), dietary custom filters (pure veg, vegan), and natural language itinerary modifications. |
| **Module 2: Real-Time Travel** | 10 | Browser geolocation, map interface, distance calculations, and travel assistance. Live traffic and dynamic road navigation are not verified. |
| **Module 3: AI Chatbot & Voice** | 10 | Travel conversation interface, conversation history, and browser speech features. AI responses depend on configured provider availability; real tool calling is not implemented. |
| **Module 4: Nearby Discovery** | 15 | Provider-backed nearby place discovery across supported categories. Results and available attributes depend on Google Places responses and credentials. |
| **Module 5: Weather Intelligence** | 8 | Open-Meteo weather and forecast integration, destination comparison, and packing assistance. Optional weather fields may be unavailable when the provider does not return them. |
| **Module 6: Route Intelligence** | 9 | Route intelligence interface. Verified live flight, train, bus, taxi, public transport, and toll integrations are not currently available. |
| **Module 7: Budget & Expenses** | 10 | Velocity tracking, accommodation/food/transit breakdowns, UPI/cash/card transaction logging, remaining budget meters, and AI money-saving advice. |
| **Module 8: Safety & Emergency Information** | 9 | Emergency information, contact management, static location sharing, and nearby facility discovery when provider data is available. No real SOS dispatch is implemented. |
| **Module 9: User Accounts** | 9 | JWT authentication, personal dashboard with trip analytics, travel style customization, saved trips, and bookmarked places library. |
| **Module 10: Proactive AI** | 10 | Proactive notification interface. Verified live traffic, attraction closure, and journey delay feeds are not available. |
| **Module 11: After Travel** | 7 | Recorded expense summaries, photo URL journal, and account-associated reviews. Verified visited-place history and personalized future-trip suggestions are not implemented. |

*Detailed verification matrix for every single feature is documented in [FEATURE_STATUS.md](./FEATURE_STATUS.md).*

---

## External API Configuration & Billing

TravelMate AI uses a combination of application code and external services. Some integrations require API credentials and may require billing or provider access. Features without verified providers are shown as unavailable rather than being populated with fabricated live data.

### 1. Google Maps Platform
- **Integration**: Map rendering and Google Places discovery are integrated. Google Routes API is not currently used for verified road-route results.
- **Provider Policy & Billing Disclosure**: Google Cloud provides a recurring $200 monthly free credit for developers, but Google Cloud Console requires billing to be activated for live API keys. Google Maps is **not** universally free.
- **Key Restrictions Best Practice**: In Google Cloud Console, restrict your API key by:
  1. **HTTP Referrers**: `http://localhost:*`, `http://127.0.0.1:*`, or your production domain.
  2. **API Restrictions**: Enable and restrict only the Google APIs actually used by the configured application. Verify the Places API version and permissions before deployment.
- **Provider dependency**: Nearby place discovery depends on Google Places credentials and provider availability. The application does not substitute fabricated places when live results are unavailable.

### 2. Google Gemini API (Free Tier)
- **Integration**: Uses the official `google-genai` SDK. The configured model and API access must be verified before relying on generated responses.
- **Quota Protection**: An in-memory response cache is implemented. The current trip planner does not use fabricated heuristic itinerary fallbacks when Gemini is unavailable.

### 3. Open-Meteo Weather
- **Integration**: 100% Free Open Data REST API.
- **No API Key Required**: Operates with zero subscriptions or authentication tokens.

### 4. Dynamic In-App Settings Configuration
API credentials are configured through the backend environment. Availability depends on valid credentials, provider permissions, quotas, and service configuration.

---

## 🚀 Quickstart & Local Installation Guide

### Prerequisites
- **Node.js**: v18+ (tested on v24.11.0)
- **Python**: 3.10+ (tested on Python 3.10.8)
- **Git**

### Step 1: Clone or Navigate to the Project
```bash
cd C:\Users\HARSH\travelmate-ai
```

### Step 2: Set Up Backend
```bash
cd backend

# 1. Activate the virtual environment
# Windows PowerShell:
..\venv\Scripts\Activate.ps1

# 2. Verify dependencies
pip install -r requirements.txt

# 3. Verify .env exists (default is pre-configured with SQLite)
# Copy from .env.example if needed:
copy .env.example .env

# 4. Start the FastAPI development server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Backend API will be accessible at:
- **API Root**: `http://127.0.0.1:8000/`
- **Interactive Swagger Docs**: `http://127.0.0.1:8000/docs`
- **ReDoc**: `http://127.0.0.1:8000/redoc`

*Pre-seeded Demo Account*:
- **Email**: `demo@travelmate.ai`
- **Password**: `password123`
*(Or click the "1-Click Sign In" button on the login screen!)*

### Step 3: Set Up Frontend
Open a new terminal window:
```bash
cd C:\Users\HARSH\travelmate-ai\frontend

# 1. Verify dependencies
npm install

# 2. Run the Vite development server
npm run dev
```
Frontend Web App will be running at:
- **Web App**: `http://localhost:5173/`

---

## 🧪 Testing Report

Latest recorded automated test results:

### Backend Tests (Pytest)
- Tests passed: 29
- Tests failed: 0
- Total tests: 29

### Frontend Tests (Vitest)
- Test files: 5 passed
- Tests passed: 42
- Tests failed: 0

### Additional Validation
- TypeScript: `npx tsc -b --pretty false` completed successfully.
- Python compilation: `python3 -m compileall -q app tests` completed successfully.
- Git whitespace validation: `git diff --check` completed successfully.

### Testing Notes
- Total automated tests passed: 71 (29 backend + 42 frontend).
- Backend tests use an isolated temporary SQLite database and disable SMTP delivery.
- Production Gmail verification and password-reset delivery require separate end-to-end verification.
- Production build, live provider integration, and complete end-to-end module verification remain separate tasks.
- These results do not claim that all 107 planned features are fully implemented or verified.

## 🚢 Production Deployment Guide

### Backend Deployment (e.g. Render, Railway, AWS ECS, or Ubuntu VPS)
1. Use standard ASGI server:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 4
   ```
2. For production databases, set `DATABASE_URL` in environment variables:
   ```env
   DATABASE_URL=postgresql://user:password@db-host:5432/travelmate
   ```
3. Update `CORS_ORIGINS` to include your production frontend domain.

### Frontend Deployment (e.g. Vercel, Netlify, Cloudflare Pages)
1. Set build command: `npm run build`
2. Set output directory: `dist`
3. Set environment variable: `VITE_API_BASE_URL=https://your-api-domain.com/api/v1`

---

## 📜 License & Compliance
This software is developed as a travel planning and management application. External provider integrations must be configured and verified before their data or functionality is represented as live.
