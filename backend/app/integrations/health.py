from typing import Any, Dict

from app.core.config import settings


class IntegrationHealthService:
    @staticmethod
    def get_status() -> Dict[str, Any]:
        maps_configured = bool(settings.GOOGLE_MAPS_API_KEY)
        gemini_configured = bool(settings.GEMINI_API_KEY)

        return {
            "status": "healthy",
            "environment": settings.ENVIRONMENT,
            "integrations": {
                "google_maps": {
                    "provider": "Google Maps Platform",
                    "api_key_configured": maps_configured,
                    "status": "configured" if maps_configured else "unavailable",
                    "note": "Nearby place discovery requires a valid Google Places API configuration."
                },
                "gemini_ai": {
                    "provider": "Google Gemini",
                    "api_key_configured": gemini_configured,
                    "status": "configured" if gemini_configured else "unavailable",
                    "note": "AI-generated chat and itinerary features require a valid Gemini API key."
                },
                "weather": {
                    "provider": "Open-Meteo",
                    "status": "configured",
                    "note": "Live weather requests depend on Open-Meteo availability."
                },
                "database": {
                    "engine": "SQLAlchemy",
                    "status": "configured",
                    "note": "Database connectivity is not actively probed by this endpoint."
                },
                "speech_and_voice": {
                    "provider": "Browser Web Speech API",
                    "status": "client_supported"
                },
                "geolocation": {
                    "provider": "Browser Geolocation API",
                    "status": "client_supported"
                }
            }
        }
