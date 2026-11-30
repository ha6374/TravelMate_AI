import asyncio
import logging
import re
from typing import Any, Dict, List, Optional

import httpx

from app.integrations.open_meteo import OpenMeteoService
from app.ai.gemini_client import gemini_client

logger = logging.getLogger("travelmate.research")


class TravelResearchService:
    OVERPASS_URLS = [
        "https://overpass-api.de/api/interpreter",
        "https://overpass.kumi.systems/api/interpreter",
    ]

    @staticmethod
    def _normalize(value: str) -> str:
        return re.sub(r"[^a-z0-9]+", " ", (value or "").lower()).strip()

    @classmethod
    async def search_places(
        cls, latitude: float, longitude: float, radius: int = 12000
    ) -> List[Dict[str, Any]]:
        query = f"""
        [out:json][timeout:12];
        (
          node["tourism"~"attraction|museum|viewpoint|gallery|zoo|theme_park"](around:{radius},{latitude},{longitude});
          way["tourism"~"attraction|museum|viewpoint|gallery|zoo|theme_park"](around:{radius},{latitude},{longitude});
          relation["tourism"~"attraction|museum|viewpoint|gallery|zoo|theme_park"](around:{radius},{latitude},{longitude});
          node["amenity"~"restaurant|cafe|fast_food"](around:{radius},{latitude},{longitude});
          way["amenity"~"restaurant|cafe|fast_food"](around:{radius},{latitude},{longitude});
          node["tourism"~"hotel|hostel|guest_house"](around:{radius},{latitude},{longitude});
          way["tourism"~"hotel|hostel|guest_house"](around:{radius},{latitude},{longitude});
        );
        out center tags;
        """

        last_error = None
        for endpoint in cls.OVERPASS_URLS:
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    response = await client.post(
                        endpoint,
                        data={"data": query},
                        headers={"User-Agent": "TravelMateAI/1.0"},
                    )
                    response.raise_for_status()
                    elements = response.json().get("elements", [])

                results = []
                seen = set()

                for item in elements:
                    tags = item.get("tags") or {}
                    name = tags.get("name") or tags.get("name:en")
                    if not name:
                        continue

                    location = item.get("center") or item
                    lat = location.get("lat")
                    lon = location.get("lon")
                    if lat is None or lon is None:
                        continue

                    key = cls._normalize(name)
                    if not key or key in seen:
                        continue
                    seen.add(key)

                    category = (
                        "food" if tags.get("amenity") in
                        ("restaurant", "cafe", "fast_food")
                        else "accommodation" if tags.get("tourism") in
                        ("hotel", "hostel", "guest_house")
                        else "sightseeing"
                    )

                    address_parts = [
                        tags.get("addr:housenumber"),
                        tags.get("addr:street"),
                        tags.get("addr:city"),
                    ]
                    address = ", ".join(x for x in address_parts if x) or None

                    osm_type = item.get("type", "node")
                    osm_id = item.get("id")

                    results.append({
                        "name": name,
                        "category": category,
                        "latitude": float(lat),
                        "longitude": float(lon),
                        "address": address,
                        "osm_type": osm_type,
                        "osm_id": osm_id,
                        "website": tags.get("website") or tags.get("contact:website"),
                        "cuisine": tags.get("cuisine"),
                        "opening_hours": tags.get("opening_hours"),
                        "source": "OpenStreetMap",
                        "source_url": f"https://www.openstreetmap.org/{osm_type}/{osm_id}",
                        "verified": True,
                    })

                return results

            except Exception as exc:
                last_error = exc
                logger.warning("Overpass endpoint %s unavailable (%s): %s", endpoint, type(exc).__name__, exc)

        logger.warning("All Overpass endpoints failed: %s", last_error)
        return []

    @classmethod
    def match_place(
        cls, name: Optional[str], places: List[Dict[str, Any]]
    ) -> Optional[Dict[str, Any]]:
        if not isinstance(name, str) or not name.strip():
            return None

        target = cls._normalize(name)
        if not target:
            return None

        valid_places = [
            (place, cls._normalize(place.get("name", "")))
            for place in places
            if isinstance(place, dict) and isinstance(place.get("name"), str)
        ]

        exact = [
            place for place, normalized in valid_places
            if normalized == target
        ]
        if len(exact) == 1:
            return exact[0]
        if exact:
            return None

        # Allow only distinctive complete-name matches at word boundaries.
        matches = []
        for place, normalized in valid_places:
            if len(normalized) < 8:
                continue

            if (
                re.search(rf"(?:^|\s){re.escape(normalized)}(?:$|\s)", target)
                or re.search(rf"(?:^|\s){re.escape(target)}(?:$|\s)", normalized)
            ):
                matches.append(place)

        return matches[0] if len(matches) == 1 else None

    @classmethod
    async def research_destination(
        cls, destination: str
    ) -> Dict[str, Any]:
        result: Dict[str, Any] = {
            "destination": destination,
            "resolved_destination": destination,
            "coordinates": None,
            "places": [],
            "weather": None,
            "sources": [],
            "limitations": [],
        }

        try:
            lat, lng, label = await OpenMeteoService.geocode_city(destination)
            result["resolved_destination"] = label
            result["coordinates"] = {
                "latitude": lat,
                "longitude": lng,
            }

            result["sources"].append({
                "title": "Open-Meteo Geocoding",
                "url": "https://open-meteo.com/",
                "provider": "Open-Meteo",
            })

            places = await cls.search_places(lat, lng)
            result["places"] = places

            if places:
                result["sources"].append({
                    "title": "OpenStreetMap place data",
                    "url": "https://www.openstreetmap.org/",
                    "provider": "OpenStreetMap",
                })
            else:
                result["limitations"].append(
                    "OpenStreetMap did not return place records for this destination."
                )

            try:
                forecast = await OpenMeteoService.get_forecast(
                    lat, lng, label
                )
                result["weather"] = forecast.model_dump()
                result["sources"].append({
                    "title": "Live weather forecast",
                    "url": "https://open-meteo.com/",
                    "provider": "Open-Meteo",
                })
            except Exception as exc:
                logger.warning("Weather research unavailable: %s", exc)
                result["limitations"].append(
                    "Weather forecast is temporarily unavailable."
                )

        except Exception as exc:
            logger.warning("Destination research failed: %s", exc)
            result["limitations"].append(
                "Destination geocoding or location research is unavailable."
            )

        return result

    @classmethod
    async def route_between(
        cls, origin: Dict[str, Any], destination: Dict[str, Any]
    ) -> Optional[Dict[str, Any]]:
        try:
            def request_route():
                import httpx as sync_httpx

                coordinates = (
                    f"{origin['longitude']},{origin['latitude']};"
                    f"{destination['longitude']},{destination['latitude']}"
                )
                response = sync_httpx.get(
                    f"https://router.project-osrm.org/route/v1/driving/{coordinates}",
                    params={"overview": "false", "steps": "false"},
                    headers={"User-Agent": "TravelMateAI/1.0"},
                    timeout=8,
                )
                response.raise_for_status()
                data = response.json()
                route = (data.get("routes") or [None])[0]
                if not route:
                    return None
                return {
                    "distance_km": round(route["distance"] / 1000, 2),
                    "duration_minutes": round(route["duration"] / 60),
                    "provider": "OSRM / OpenStreetMap",
                    "traffic_included": False,
                    "verified": True,
                }

            return await asyncio.to_thread(request_route)
        except Exception as exc:
            logger.warning("OSRM route unavailable: %s", exc)
            return None

    @staticmethod
    async def generate_json(prompt: str, system_instruction: str):
        return await asyncio.to_thread(
            gemini_client.generate_json, prompt, system_instruction
        )

    @staticmethod
    async def generate_text(prompt: str):
        return await asyncio.to_thread(gemini_client.generate_text, prompt)
