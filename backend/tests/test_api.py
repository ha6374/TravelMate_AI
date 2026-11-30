from fastapi.testclient import TestClient

from app.main import app


def test_root():
    with TestClient(app) as client:
        response = client.get("/")

    assert response.status_code == 200
    data = response.json()
    assert data["platform"] == "TravelMate AI"
    assert data["status"] == "operational"


def test_health_check_reports_integration_configuration():
    with TestClient(app) as client:
        response = client.get("/api/v1/health")

    assert response.status_code == 200
    data = response.json()

    assert data["status"] == "healthy"
    assert "integrations" in data

    integrations = data["integrations"]
    assert integrations["google_maps"]["provider"] == "Google Maps Platform"
    assert isinstance(integrations["google_maps"]["api_key_configured"], bool)
    assert integrations["gemini_ai"]["provider"] == "Google Gemini"
    assert isinstance(integrations["gemini_ai"]["api_key_configured"], bool)
    assert integrations["weather"]["provider"] == "Open-Meteo"
    assert integrations["database"]["status"] == "configured"


    assert integrations["google_maps"]["status"] in {
        "configured", "unavailable"
    }
    assert "Nearby place discovery" in integrations["google_maps"]["note"]

    assert integrations["gemini_ai"]["status"] in {
        "configured", "unavailable"
    }
    assert "AI-generated chat and itinerary" in integrations["gemini_ai"]["note"]

    assert integrations["weather"]["status"] == "configured"
    assert "not actively probed" in integrations["database"]["note"]


def test_route_comparison_rejects_same_origin_and_destination():
    with TestClient(app) as client:
        response = client.get(
            "/api/v1/routes/compare",
            params={"origin": "Delhi", "destination": "Delhi"}
        )

    assert response.status_code == 422
