import pytest
from fastapi.testclient import TestClient
from app.main import app

def test_root():
    with TestClient(app) as client:
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert data["platform"] == "TravelMate AI"
        assert data["status"] == "operational"

def test_health_check():
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "integrations" in data
        assert "google_maps" in data["integrations"]
        assert "gemini_ai" in data["integrations"]
        assert "weather" in data["integrations"]

def test_auth_and_full_workflow():
    with TestClient(app) as client:
        # 1. Login
        login_res = client.post("/api/v1/auth/login", json={
            "email": "demo@travelmate.ai",
            "password": "password123"
        })
        assert login_res.status_code == 200
        auth_data = login_res.json()
        assert "access_token" in auth_data
        token = auth_data["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2. Destination Recommendations
        dest_res = client.get("/api/v1/trips/destinations/recommendations?budget=30000", headers=headers)
        assert dest_res.status_code == 200
        assert len(dest_res.json()) > 0

        # 3. AI Trip Plan Generation
        trip_plan_res = client.post("/api/v1/trips/generate", json={
            "destination": "Jaipur, Rajasthan",
            "start_date": "2026-11-10",
            "end_date": "2026-11-12",
            "budget": 20000,
            "budget_currency": "INR",
            "party_type": "solo",
            "group_size": 1,
            "interests": ["heritage", "food"],
            "dietary": "vegetarian",
            "pace": "moderate"
        }, headers=headers)
        assert trip_plan_res.status_code == 200
        plan = trip_plan_res.json()
        assert "days" in plan
        assert len(plan["days"]) >= 2

        # 4. Save Trip
        save_res = client.post("/api/v1/trips/save", json=plan, headers=headers)
        assert save_res.status_code == 200
        saved_trip = save_res.json()
        trip_id = saved_trip["id"]

        # 5. Nearby Discovery
        nearby_res = client.post("/api/v1/discovery/nearby", json={
            "latitude": 26.9124,
            "longitude": 75.7873,
            "category": "veg_restaurant",
            "radius_meters": 5000,
            "min_rating": 4.0
        }, headers=headers)
        assert nearby_res.status_code == 200
        nearby_data = nearby_res.json()
        assert len(nearby_data["places"]) > 0
        assert nearby_data["places"][0]["is_vegetarian"] is True

        # 6. Weather Forecast
        weather_res = client.get("/api/v1/weather/forecast?destination=Jaipur")
        assert weather_res.status_code == 200
        weather_data = weather_res.json()
        assert "current" in weather_data
        assert "daily_forecast" in weather_data

        # 7. Route Intelligence Comparison
        route_res = client.get("/api/v1/routes/compare?origin=Delhi&destination=Jaipur")
        assert route_res.status_code == 200
        route_data = route_res.json()
        assert len(route_data["options"]) >= 3

        # 8. Budget & Expenses
        exp_res = client.post("/api/v1/budget/expenses", json={
            "trip_id": trip_id,
            "category": "food",
            "amount": 850.0,
            "currency": "INR",
            "description": "Authentic Rajasthani Thali lunch",
            "date": "2026-11-10",
            "payment_method": "upi"
        }, headers=headers)
        assert exp_res.status_code == 200

        budget_summary = client.get(f"/api/v1/budget/summary?trip_id={trip_id}", headers=headers)
        assert budget_summary.status_code == 200
        b_data = budget_summary.json()
        assert b_data["total_spent"] >= 850.0

        # 9. Safety & SOS
        safety_hub = client.get("/api/v1/safety/hub?latitude=26.9124&longitude=75.7873", headers=headers)
        assert safety_hub.status_code == 200
        s_data = safety_hub.json()
        assert len(s_data["hospitals"]) > 0
        assert len(s_data["helplines"]) > 0

        # 10. Proactive AI Feed
        feed_res = client.get("/api/v1/proactive/feed?destination=Jaipur", headers=headers)
        assert feed_res.status_code == 200
        assert len(feed_res.json()["alerts"]) > 0

        # 11. After Travel Summary
        after_travel = client.get(f"/api/v1/after-travel/summary/{trip_id}", headers=headers)
        assert after_travel.status_code == 200
        assert "ai_travelogue" in after_travel.json()
