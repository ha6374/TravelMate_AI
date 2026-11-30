import re
from typing import Dict, Any, List, Optional

from app.ai.travel_research_service import TravelResearchService
from app.integrations.open_meteo import OpenMeteoService


class TravelChatService:
    SYSTEM_PROMPT = """
You are TravelMate AI, a travel research assistant.

Give practical, accurate and helpful travel advice.
Support English, Hindi and Hinglish according to the requested language.
Use the supplied research data and conversation history.
Never invent prices, ratings, opening hours, bookings, schedules or availability.
Clearly distinguish verified place records from general advice.
If research data is missing, say so honestly.
For emergencies in India, tell the user to call 112 directly.
Never claim that an SOS alert was dispatched.
Do not claim that a booking was made.
"""

    @staticmethod
    def _extract_route_destination(message: str) -> Optional[str]:
        """Extract a clearly stated destination without guessing."""
        text = (message or "").strip()
        patterns = (
            r"\bhow\s+far\s+is\s+(.+?)\s+from\s+(?:here|my\s+location)\b",
            r"\bfrom\s+(?:here|my\s+location)\s+to\s+(.+?)(?=[?.!,;]|$)",
            r"\b(?:route|distance|travel\s+time|drive)\s+(?:to|for)\s+(.+?)(?=[?.!,;]|$)",
            r"\b(.+?)\s+(?:tak|ka\s+route|ki\s+distance|kitna\s+door|kitni\s+door)\b",
            r"(.+?)\s+(?:तक|का\s+रूट|की\s+दूरी|कितना\s+दूर|कितनी\s+दूर)\b",
        )
        for pattern in patterns:
            match = re.search(pattern, text, flags=re.IGNORECASE)
            if not match:
                continue
            candidate = match.group(1).strip(" \\t.,!?;:")
            candidate = re.sub(
                r"^(?:the\s+)?(?:city\s+of\s+)?",
                "",
                candidate,
                flags=re.IGNORECASE
            )
            if 2 <= len(candidate) <= 70 and re.search(r"[A-Za-z\u0900-\u097F]", candidate):
                return candidate
        return None

    @classmethod
    async def process_message(
        cls,
        user_message: str,
        history: List[Dict[str, str]],
        user_coords: Optional[Dict[str, float]] = None,
        language: str = "en",
        current_destination: Optional[str] = None
    ) -> Dict[str, Any]:
        text = user_message.lower()
        intent = "travel_advice"

        food_terms = ["restaurant", "food", "eat", "vegetarian", "veg", "cafe", "dhaba"]
        weather_terms = ["weather", "rain", "temperature", "forecast", "hot", "cold"]
        route_terms = [
            "route", "distance", "how far", "travel time", "drive",
            "kitna door", "kitni door", "ka route", "ki distance",
            "raasta", "rasta", "दूरी", "कितनी दूर", "कितना दूर",
            "रास्ता", "रूट", "तक कैसे"
        ]
        hotel_terms = ["hotel", "stay", "accommodation", "hostel"]
        emergency_terms = ["emergency", "sos", "police", "hospital", "danger", "unsafe"]

        if any(x in text for x in emergency_terms):
            intent = "safety_information"
        elif any(x in text for x in weather_terms):
            intent = "weather"
        elif any(x in text for x in route_terms):
            intent = "route"
        elif any(x in text for x in food_terms):
            intent = "food_discovery"
        elif any(x in text for x in hotel_terms):
            intent = "accommodation"

        research = {
            "places": [],
            "weather": None,
            "sources": [],
            "limitations": [],
            "coordinates": None,
        }

        destination = current_destination.strip() if current_destination and current_destination.strip() else None
        origin_coords = None

        # Preserve GPS coordinates even when a destination is also supplied.
        if user_coords:
            try:
                lat = float(user_coords["latitude"])
                lng = float(user_coords["longitude"])
                if not (-90 <= lat <= 90 and -180 <= lng <= 180):
                    raise ValueError("Coordinates out of range")
                origin_coords = {"latitude": lat, "longitude": lng}
                research["coordinates"] = origin_coords
            except (KeyError, TypeError, ValueError):
                research["limitations"].append(
                    "Current location coordinates are invalid or unavailable."
                )

        if destination:
            try:
                destination_research = await TravelResearchService.research_destination(destination)
                research.update(destination_research)
                # Do not replace the traveller's GPS origin with destination coordinates.
                research["origin_coordinates"] = origin_coords
            except Exception:
                research["limitations"].append(
                    "Destination research is temporarily unavailable."
                )

        if origin_coords:
            try:
                nearby = await TravelResearchService.search_places(
                    origin_coords["latitude"], origin_coords["longitude"], radius=8000
                )
                research["nearby_places"] = nearby
                if not destination:
                    research["places"] = nearby
                research["sources"].append({
                    "title": "OpenStreetMap nearby places",
                    "url": "https://www.openstreetmap.org/",
                    "provider": "OpenStreetMap",
                })
            except Exception:
                research["limitations"].append(
                    "Nearby place research is temporarily unavailable."
                )

        if intent == "weather" and research.get("weather") is None:
            try:
                if origin_coords:
                    forecast = await OpenMeteoService.get_forecast(
                        origin_coords["latitude"],
                        origin_coords["longitude"],
                        "Current location",
                    )
                    research["weather"] = forecast.model_dump()
                    research["sources"].append({
                        "title": "Live weather forecast",
                        "url": "https://open-meteo.com/",
                        "provider": "Open-Meteo",
                    })
            except Exception:
                research["limitations"].append(
                    "Live weather is temporarily unavailable for this location."
                )

        if not destination and not origin_coords and intent != "safety_information":
            research["limitations"].append(
                "No destination or device location was supplied. "
                "Ask the traveller which city or area they mean."
            )

        if intent == "route":
            route_destination = destination or cls._extract_route_destination(user_message)
            if route_destination and not destination:
                destination = route_destination

            if origin_coords and route_destination:
                try:
                    dest_lat, dest_lng, resolved_label = (
                        await OpenMeteoService.geocode_city(route_destination)
                    )
                    route = await TravelResearchService.route_between(
                        origin_coords,
                        {"latitude": dest_lat, "longitude": dest_lng},
                    )
                    if route:
                        research["route"] = {
                            "from": "Current location",
                            "to": resolved_label,
                            **route,
                        }
                        research["sources"].append({
                            "title": "OSRM driving route",
                            "url": "https://project-osrm.org/",
                            "provider": "OSRM",
                        })
                    else:
                        research["limitations"].append(
                            "A driving route could not be retrieved."
                        )
                except Exception:
                    research["limitations"].append(
                        "The destination route could not be resolved."
                    )
            else:
                research["limitations"].append(
                    "For a route estimate, share your current location and name "
                    "the destination clearly (for example, 'route to Bhopal')."
                )

        if intent == "weather" and research.get("weather") is None:
            research["limitations"].append(
                "A live weather forecast could not be retrieved."
            )

        recent = history[-10:] if history else []
        dialogue = "\n".join(
            f"{m.get('role', 'user')}: {m.get('content', '')}"
            for m in recent
        )

        prompt = f"""
{cls.SYSTEM_PROMPT}

Requested language: {language}
Detected topic: {intent}
Current destination: {destination or "Not provided"}

Conversation:
{dialogue}

Latest user message:
{user_message}

RESEARCH DATA:
{research}

Answer the user's actual question.
For place recommendations, use only supplied place records and their categories.
For weather questions, use only supplied forecast data.
For routes, use only the supplied route estimate. State that OSRM estimates
are driving distances without live traffic. Never invent road distances.
For vegetarian requests, do not assume a restaurant is vegetarian unless the
record explicitly supports it. OSM category alone is not proof of vegetarian food.
When no location is known, ask for the destination or location permission.
Mention source providers when relevant.
Keep the response clear and reasonably concise.
"""

        reply = await TravelResearchService.generate_text(prompt)
        if not reply or not reply.strip():
            raise RuntimeError("Gemini AI is unavailable or its free-tier quota has been reached.")

        metadata = {
            "intent": intent,
            "sources": research.get("sources", []),
            "places": research.get("places", [])[:30],
            "nearby_places": research.get("nearby_places", [])[:30],
            "weather": research.get("weather"),
            "route": research.get("route"),
            "limitations": research.get("limitations", []),
            "research_provider": [
                "Gemini free tier",
                "OpenStreetMap / Overpass",
                "Open-Meteo",
                "OSRM when requested",
            ],
        }

        return {
            "reply": reply.strip(),
            "intent": intent,
            "language": language,
            "metadata": metadata,
        }
