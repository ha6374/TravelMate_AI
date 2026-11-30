import logging
from app.integrations.google_maps import GoogleMapsService
from app.schemas.safety import SafetyHubResponse, EmergencyFacility, Helpline

logger = logging.getLogger("travelmate.emergency")


class EmergencyAssistantService:
    NATIONAL_HELPLINES = [
        Helpline(
            name="National Emergency Number",
            number="112",
            description="Emergency assistance for police, fire and medical emergencies.",
            category="general"
        ),
        Helpline(
            name="Tourist Helpline",
            number="1363",
            description="Ministry of Tourism assistance for tourists.",
            category="tourist"
        )
    ]

    @classmethod
    async def _nearby_facilities(cls, lat, lng, place_type):
        places = await GoogleMapsService.search_places(
            lat, lng, [place_type], radius_meters=10000
        )
        facilities = []

        for item in places:
            location = item.get("location") or {}
            place_lat = location.get("latitude")
            place_lng = location.get("longitude")
            if place_lat is None or place_lng is None:
                continue

            display_name = item.get("displayName") or {}
            opening = item.get("currentOpeningHours") or {}

            facilities.append(EmergencyFacility(
                id=item.get("id") or "",
                name=display_name.get("text") or "Unnamed facility",
                type=place_type,
                distance_km=GoogleMapsService.distance_km(
                    lat, lng, place_lat, place_lng
                ),
                address=item.get("formattedAddress"),
                phone=item.get("nationalPhoneNumber"),
                is_open_now=opening.get("openNow"),
                latitude=place_lat,
                longitude=place_lng
            ))

        return sorted(
            facilities,
            key=lambda item: item.distance_km if item.distance_km is not None else float("inf")
        )[:10]

    @classmethod
    async def get_safety_hub_data(cls, lat, lng):
        hospitals, police = await __import__("asyncio").gather(
            cls._nearby_facilities(lat, lng, "hospital"),
            cls._nearby_facilities(lat, lng, "police")
        )

        return SafetyHubResponse(
            user_location={"latitude": lat, "longitude": lng},
            status="provider_available",
            hospitals=hospitals,
            police_stations=police,
            helplines=cls.NATIONAL_HELPLINES,
            location_safety_score=None,
            safety_advisory=(
                "Nearby facilities are sourced from Google Places. "
                "Call the facility to confirm emergency services and operating hours."
            ),
            emergency_ai_guidance=(
                "TravelMate AI does not dispatch emergency services. "
                "For immediate assistance in India, call 112 directly."
            )
        )
