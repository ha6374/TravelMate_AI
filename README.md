# TravelMate AI — Explore Smarter. Travel Better.

> **Complete AI-Powered Real-Time Travel Assistance Platform**  
> *Production-Oriented Full-Stack Platform delivering all 107 Planned Features*

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19.x-61DAFB.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-38B2AC.svg)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-100%25%20Passing-emerald.svg)](https://pytest.org/)
[![Features](https://img.shields.io/badge/Features-107%2F107%20Delivered-teal.svg)](./FEATURE_STATUS.md)

---

## 🧭 Product Vision & Architecture

**TravelMate AI** is an autonomous travel companion engineered with an **India-first strategy** and architected for global expansion. Unlike basic static landing pages, TravelMate AI provides an interconnected ecosystem spanning pre-travel planning, real-time live navigation, in-trip safety and voice assistance, and post-trip memory archiving across **107 fully implemented features**.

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
        SafetyModule["Emergency 112 SOS Dispatcher"]
        DiscoveryModule["Google Places & Curated Engine"]
        WeatherModule["Open-Meteo Weather Service"]
        MemoryModule["After-Travel & Photo Journal"]
    end
    
    subgraph External ["Free & Open Providers (Zero Paid Subscriptions)"]
        GeminiAI["Google Gemini 1.5 Flash (Free Tier)"]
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
| **Module 2: Real-Time Travel** | 10 | Satellite GPS live tracking, turn-by-turn navigation, speed and ETA counters, traffic flow indicator, and detour alerts. |
| **Module 3: AI Chatbot & Voice** | 10 | Multilingual chat (English, Hindi, Spanish, French, German, Tamil), Web Speech API Speech-to-Text & Text-to-Speech, tool calling for dining and safety. |
| **Module 4: Nearby Discovery** | 15 | Google Places discovery covering attractions, pure vegetarian eateries, 24x7 hospitals, police stations, ATMs, fuel stations, with rating, distance, price, and open-now filters. |
| **Module 5: Weather Intelligence** | 8 | Live Open-Meteo meteorological feed, temperature monitoring, 7-day forecast, rain probabilities (mm), severe weather alerts, destination comparison, and dynamic packing checklist. |
| **Module 6: Route Intelligence** | 9 | Multi-modal comparison across Flights, Vande Bharat Trains, Interstate Buses, Outstation Taxis, and Metro connections with fares, carbon footprint, and highway toll estimates. |
| **Module 7: Budget & Expenses** | 10 | Velocity tracking, accommodation/food/transit breakdowns, UPI/cash/card transaction logging, remaining budget meters, and AI money-saving advice. |
| **Module 8: Safety & 112 SOS Hub** | 9 | High-priority SOS panic trigger, WhatsApp live location sharing, 24x7 hospital finder, national helplines (112, 100, 108, 1363), and guardian contact manager. |
| **Module 9: User Accounts** | 9 | JWT authentication, personal dashboard with trip analytics, travel style customization, saved trips, and bookmarked places library. |
| **Module 10: Proactive AI** | 10 | Real-time proactive notifications for highway traffic diversions, monument preservation closures, departure optimization, and daily local insights. |
| **Module 11: After Travel** | 7 | Comprehensive post-trip dossier, budget adherence scorecard, visited places history, photo journal gallery with tag filters, verified reviews, and AI travelogue generation. |

*Detailed verification matrix for every single feature is documented in [FEATURE_STATUS.md](./FEATURE_STATUS.md).*

---

## 🛡️ Zero-Paid API Strategy & Key Configuration

TravelMate AI is built around a **Zero Paid API Subscription** guarantee. It runs fully functional out-of-the-box locally without requiring any credit card or paid services.

### 1. Google Maps Platform
- **Integration**: Supports Google Maps JavaScript API, Google Places API, and Google Routes API.
- **Provider Policy & Billing Disclosure**: Google Cloud provides a recurring $200 monthly free credit for developers, but Google Cloud Console requires billing to be activated for live API keys. Google Maps is **not** universally free.
- **Key Restrictions Best Practice**: In Google Cloud Console, restrict your API key by:
  1. **HTTP Referrers**: `http://localhost:*`, `http://127.0.0.1:*`, or your production domain.
  2. **API Restrictions**: Restrict specifically to `Maps JavaScript API`, `Places API (New)`, and `Routes API`.
- **Zero-Breakage Fallback Guarantee**: If no Google Maps API key is configured, TravelMate AI automatically activates its interactive open coordinates engine and verified curated database, allowing interactive zoom, pan, marker selection, and route visualization without crashing or showing errors!

### 2. Google Gemini API (Free Tier)
- **Integration**: Uses Google Gemini 1.5 Flash via Google AI Studio (`https://aistudio.google.com/`).
- **Quota Protection**: Incorporates an in-memory TTL response cache (1-hour TTL) and heuristic fallbacks to prevent quota exhaustion on free-tier limits.

### 3. Open-Meteo Weather
- **Integration**: 100% Free Open Data REST API.
- **No API Key Required**: Operates with zero subscriptions or authentication tokens.

### 4. Dynamic In-App Settings Configuration
Users can add or update their Google Maps and Gemini API keys at any time via the in-app **Settings Modal** (accessible via the gear icon in the navigation bar) or via `.env`.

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

Both backend unit/integration tests and frontend production builds have been verified:

### Backend Test Suite (`pytest`)
To execute the automated test suite:
```bash
cd C:\Users\HARSH\travelmate-ai\backend
..\venv\Scripts\pytest -v tests/test_api.py
```
**Test Results**:
```
tests/test_api.py::test_root PASSED
tests/test_api.py::test_health_check PASSED
tests/test_api.py::test_auth_and_full_workflow PASSED (Auth, Trip Planner, Saved Trips, Nearby Discovery, Weather, Routes, Budget, Safety SOS, Proactive Feed, After Travel Summary)
======================= 3 passed in 7.01s ========================
```

### Frontend Production Build (`npm run build`)
To execute TypeScript type checking and Vite production bundling:
```bash
cd C:\Users\HARSH\travelmate-ai\frontend
npm run build
```
**Build Results**:
```
vite building client environment for production...
✓ 2189 modules transformed.
dist/index.html                   1.46 kB │ gzip:   0.82 kB
dist/assets/index-CUJvKpAC.css   77.41 kB │ gzip:  11.91 kB
dist/assets/index-CncETL7A.js   565.64 kB │ gzip: 158.61 kB
✓ built in 1.81s with 0 errors
```

---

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
This software is developed for autonomous real-time travel assistance with full compliance with Google Maps Platform API terms, Google Gemini terms of service, and Open-Meteo open data guidelines.
