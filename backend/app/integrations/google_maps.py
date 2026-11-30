import logging
import math
import httpx
from typing import Optional, List
from app.core.config import settings
from app.schemas.discovery import PlaceItem, DiscoveryResponse
from app.integrations.google_api_errors import get_google_api_error

logger = logging.getLogger("travelmate.google_maps")


class GoogleMapsService:
    PLACES_URL = "https://places.googleapis.com/v1/places:searchNearby"

    TYPE_MAP = {
        "tourist_attraction": ["tourist_attraction"],
        "restaurant": ["restaurant"],
        "veg_restaurant": ["restaurant"],
        "hotel": ["hotel"],
        "hospital": ["hospital"],
        "police": ["police"],
        "atm": ["atm"],
        "shopping_mall": ["shopping_mall"],
        "cafe": ["cafe"],
        "pharmacy": ["pharmacy"],
        "gas_station": ["gas_station"],
    }

    @staticmethod
    def distance_km(lat1, lng1, lat2, lng2):
        p1, p2 = math.radians(lat1), math.radians(lat2)
        dp = math.radians(lat2 - lat1)
        dl = math.radians(lng2 - lng1)
        value = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
        return round(6371 * 2 * math.atan2(math.sqrt(value), math.sqrt(1 - value)), 2)

    @classmethod
    async def search_places(cls, lat, lng, included_types, radius_meters=5000, keyword=None):
        api_key = settings.GOOGLE_MAPS_API_KEY
        if not api_key:
            raise RuntimeError("Google Maps API key is not configured")

        body = {
            "includedTypes": included_types,
            "maxResultCount": 20,
            "locationRestriction": {
                "circle": {
                    "center": {"latitude": lat, "longitude": lng},
                    "radius": float(radius_meters)
                }
            }
        }

        endpoint = cls.PLACES_URL

        if keyword:
            endpoint = "https://places.googleapis.com/v1/places:searchText"
            body = {
                "textQuery": keyword,
                "pageSize": 20,
                "locationBias": {
                    "circle": {
                        "center": {"latitude": lat, "longitude": lng},
                        "radius": float(radius_meters)
                    }
                }
            }
            if included_types:
                body["includedType"] = included_types[0]

        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": (
                "places.id,places.displayName,places.formattedAddress,"
                "places.location,places.rating,places.userRatingCount,"
                "places.priceLevel,places.currentOpeningHours,"
                "places.nationalPhoneNumber,places.websiteUri,places.types"
            )
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.post(endpoint, json=body, headers=headers)

            if response.status_code != 200:
                logger.error("Places API error: HTTP %s, response=%s",
                             response.status_code, response.text[:500])
                raise get_google_api_error(response, "Google Places")

            return response.json().get("places", [])

        except httpx.RequestError as exc:
            logger.exception("Places API network error")
            raise RuntimeError("Google Places provider is unavailable") from exc

    @classmethod
    async def search_nearby(
        cls, lat: float, lng: float, category: str = "tourist_attraction",
        radius_meters: int = 5000, min_rating: float = 0.0,
        price_level: Optional[int] = None, open_now: bool = False,
        keyword: Optional[str] = None
    ) -> DiscoveryResponse:
        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            raise ValueError("Invalid coordinates")
        if not 100 <= radius_meters <= 50000:
            raise ValueError("Radius must be between 100 and 50000 metres")

        types = cls.TYPE_MAP.get(category, [category])
        raw_places = await cls.search_places(lat, lng, types, radius_meters, keyword)
        places: List[PlaceItem] = []

        for item in raw_places:
            location = item.get("location") or {}
            place_lat = location.get("latitude")
            place_lng = location.get("longitude")
            if place_lat is None or place_lng is None:
                continue

            rating = item.get("rating")
            if rating is not None and rating < min_rating:
                continue

            level = item.get("priceLevel")
            if price_level is not None:
                price_map = {
                    "PRICE_LEVEL_FREE": 0,
                    "PRICE_LEVEL_INEXPENSIVE": 1,
                    "PRICE_LEVEL_MODERATE": 2,
                    "PRICE_LEVEL_EXPENSIVE": 3,
                    "PRICE_LEVEL_VERY_EXPENSIVE": 4
                }
                numeric_level = price_map.get(level)
                if numeric_level is None or numeric_level != price_level:
                    continue

            opening = item.get("currentOpeningHours") or {}
            is_open = opening.get("openNow")
            if open_now and is_open is not True:
                continue

            display_name = item.get("displayName") or {}
            places.append(PlaceItem(
                id=item.get("id"),
                name=display_name.get("text") or "Unnamed place",
                category=category,
                address=item.get("formattedAddress"),
                latitude=place_lat,
                longitude=place_lng,
                rating=rating,
                user_ratings_total=item.get("userRatingCount"),
                price_level=None,
                is_open=is_open if isinstance(is_open, bool) else None,
                photos=[],
                phone=item.get("nationalPhoneNumber"),
                website=item.get("websiteUri"),
                distance_km=cls.distance_km(lat, lng, place_lat, place_lng),
                source="google_places_api_new"
            ))

        places.sort(key=lambda p: p.distance_km if p.distance_km is not None else float("inf"))

        return DiscoveryResponse(
            category=category,
            total_count=len(places),
            places=places,
            center_lat=lat,
            center_lng=lng,
            provider="google_places_api_new"
        )
