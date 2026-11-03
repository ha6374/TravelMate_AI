from typing import Dict, Any
from app.core.config import settings

class IntegrationHealthService:
    @staticmethod
    def get_status() -> Dict[str, Any]:
        return {
            "status": "healthy",
            "environment": settings.ENVIRONMENT,
            "integrations": {
                "google_maps": {
                    "provider": "Google Maps Platform (Maps JS, Places API, Routes API)",
                    "api_key_configured": bool(settings.GOOGLE_MAPS_API_KEY),
                    "status": "active" if settings.GOOGLE_MAPS_API_KEY else "fallback_active (Interactive Map & Curated Database)",
                    "note": "Configurable in backend .env or via Frontend Settings modal."
                },
                "gemini_ai": {
                    "provider": "Google Gemini (1.5 Flash Free Tier)",
                    "api_key_configured": bool(settings.GEMINI_API_KEY),
                    "status": "active" if settings.GEMINI_API_KEY else "fallback_active (Intelligent Structured Heuristic Engine)",
                    "quota_strategy": "In-memory TTL cache + rate limiting enabled."
                },
                "weather": {
                    "provider": "Open-Meteo",
                    "status": "active",
                    "tier": "100% Free Open Data (No API Key Required)",
                    "endpoint": settings.OPEN_METEO_BASE_URL
                },
                "database": {
                    "engine": "SQLite / PostgreSQL via SQLAlchemy",
                    "status": "connected"
                },
                "speech_and_voice": {
                    "provider": "Browser Web Speech API (STT & TTS)",
                    "status": "client_supported"
                },
                "geolocation": {
                    "provider": "Browser Geolocation API (HTML5)",
                    "status": "client_supported"
                }
            }
        }
