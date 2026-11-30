import logging
import httpx
import time
import threading

from app.core.config import settings
from app.schemas.route import RouteComparisonResponse, TransportOption

logger = logging.getLogger("travelmate.routes")


class RouteIntelligenceService:
    GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json"
    ROUTES_URL = "https://routes.googleapis.com/directions/v2:computeRoutes"

    _geocode_cache = {}
    _nominatim_lock = threading.Lock()
    _last_nominatim_request = 0.0

    @classmethod
    def _geocode_osm(cls, address):
        cache_key = address.strip().casefold()
        if cache_key in cls._geocode_cache:
            return cls._geocode_cache[cache_key].copy()

        try:
            # Public Nominatim usage policy: maximum one request per second.
            with cls._nominatim_lock:
                wait = 1.0 - (time.monotonic() - cls._last_nominatim_request)
                if wait > 0:
                    time.sleep(wait)

                response = httpx.get(
                    "https://nominatim.openstreetmap.org/search",
                    params={"q": address, "format": "jsonv2", "limit": 1},
                    headers={"User-Agent": "TravelMateAI/1.0 (route geocoding)"},
                    timeout=20,
                )
                cls._last_nominatim_request = time.monotonic()

            response.raise_for_status()
            results = response.json()

            if not results:
                raise ValueError(f"Could not locate address: {address}")

            coords = {
                "latitude": float(results[0]["lat"]),
                "longitude": float(results[0]["lon"]),
            }
            cls._geocode_cache[cache_key] = coords
            return coords.copy()

        except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
            logger.warning("OpenStreetMap geocoding failed for %s: %s", address, exc)
            raise RuntimeError(
                f"Could not locate '{address}' using available geocoding services."
            ) from exc

    @classmethod
    def geocode(cls, address):
        key = settings.GOOGLE_MAPS_API_KEY

        if key:
            try:
                response = httpx.get(
                    cls.GEOCODE_URL,
                    params={"address": address, "key": key},
                    timeout=15,
                )
                if response.status_code == 200:
                    data = response.json()
                    if data.get("status") == "OK" and data.get("results"):
                        location = data["results"][0]["geometry"]["location"]
                        return {
                            "latitude": float(location["lat"]),
                            "longitude": float(location["lng"]),
                        }
                    logger.warning(
                        "Google Geocoding status %s; falling back to OSM.",
                        data.get("status"),
                    )
                else:
                    logger.warning(
                        "Google Geocoding HTTP %s; falling back to OSM.",
                        response.status_code,
                    )
            except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
                logger.warning("Google Geocoding failed; using OSM: %s", exc)

        return cls._geocode_osm(address)

    @classmethod
    def _osrm_route(cls, origin, destination, origin_coords, destination_coords):
        coordinates = (
            f"{origin_coords['longitude']},{origin_coords['latitude']};"
            f"{destination_coords['longitude']},{destination_coords['latitude']}"
        )

        try:
            response = httpx.get(
                f"https://router.project-osrm.org/route/v1/driving/{coordinates}",
                params={
                    "overview": "false",
                    "alternatives": "true",
                    "steps": "false",
                },
                headers={"User-Agent": "TravelMateAI/1.0"},
                timeout=30,
            )
            response.raise_for_status()
            data = response.json()

            if data.get("code") != "Ok" or not data.get("routes"):
                raise RuntimeError("OSRM returned no road routes.")

            options = []
            for index, route in enumerate(data["routes"]):
                distance = route.get("distance")
                duration = route.get("duration")

                if not isinstance(distance, (int, float)) or not isinstance(duration, (int, float)):
                    continue

                minutes = round(duration / 60)
                options.append(TransportOption(
                    mode="taxi",
                    provider="OSRM / OpenStreetMap",
                    route_name=f"Driving Route {index + 1}",
                    duration_str=f"{minutes} min",
                    duration_minutes=minutes,
                    distance_km=round(distance / 1000, 2),
                    fare_estimated=None,
                    fare_currency=None,
                    highlights=[
                        "Road distance from OpenStreetMap road network",
                        "Estimated duration without live traffic",
                    ],
                ))

            if not options:
                raise RuntimeError("OSRM returned no usable route information.")

            options.sort(
                key=lambda item: item.duration_minutes
                if item.duration_minutes is not None else float("inf")
            )
            best = options[0]

            return RouteComparisonResponse(
                origin=origin,
                destination=destination,
                origin_coords=origin_coords,
                destination_coords=destination_coords,
                distance_km=best.distance_km,
                options=options,
                multi_modal_routes=[],
                fastest_option=best.route_name,
                cheapest_option=None,
                recommended_option=best.route_name,
                toll_total_estimate=None,
                ai_route_advice=(
                    "Driving routes use OSRM and OpenStreetMap road data. "
                    "Durations are estimates without live traffic. "
                    "Transport schedules, fares and toll prices are not available."
                ),
                provider="openstreetmap_osrm",
                data_verified=True,
            )

        except (httpx.HTTPError, ValueError, KeyError, TypeError, RuntimeError) as exc:
            logger.warning("OSRM route calculation failed: %s", exc)
            raise RuntimeError(
                "Free OpenStreetMap routing is currently unavailable for this journey."
            ) from exc

    @classmethod
    def get_route_comparison(cls, origin, destination):
        origin = origin.strip()
        destination = destination.strip()

        if not origin or not destination:
            raise ValueError("Origin and destination are required.")

        if origin.casefold() == destination.casefold():
            raise ValueError("Origin and destination must be different.")

        origin_coords = cls.geocode(origin)
        destination_coords = cls.geocode(destination)

        key = settings.GOOGLE_MAPS_API_KEY

        if key:
            payload = {
                "origin": {"location": {"latLng": {
                    "latitude": origin_coords["latitude"],
                    "longitude": origin_coords["longitude"],
                }}},
                "destination": {"location": {"latLng": {
                    "latitude": destination_coords["latitude"],
                    "longitude": destination_coords["longitude"],
                }}},
                "travelMode": "DRIVE",
                "routingPreference": "TRAFFIC_UNAWARE",
                "computeAlternativeRoutes": True,
                "languageCode": "en-IN",
                "units": "METRIC",
            }

            headers = {
                "Content-Type": "application/json",
                "X-Goog-Api-Key": key,
                "X-Goog-FieldMask": (
                    "routes.distanceMeters,routes.duration,"
                    "routes.description,routes.polyline.encodedPolyline"
                ),
            }

            try:
                response = httpx.post(
                    cls.ROUTES_URL,
                    json=payload,
                    headers=headers,
                    timeout=25,
                )
                response.raise_for_status()
                data = response.json()

                routes = data.get("routes", [])
                if routes:
                    options = []

                    for index, route in enumerate(routes):
                        distance_m = route.get("distanceMeters")
                        duration = route.get("duration", "0s")

                        try:
                            seconds = int(str(duration).removesuffix("s"))
                        except (TypeError, ValueError):
                            seconds = None

                        distance_km = (
                            round(distance_m / 1000, 2)
                            if isinstance(distance_m, (int, float)) else None
                        )
                        minutes = round(seconds / 60) if seconds is not None else None

                        options.append(TransportOption(
                            mode="taxi",
                            provider="Google Routes API",
                            route_name=route.get("description") or f"Route {index + 1}",
                            duration_str=f"{minutes} min" if minutes is not None else None,
                            duration_minutes=minutes,
                            distance_km=distance_km,
                            fare_estimated=None,
                            fare_currency=None,
                            highlights=[
                                "Road route from Google Routes API",
                                "Traffic-unaware duration",
                            ],
                        ))

                    options.sort(
                        key=lambda item: item.duration_minutes
                        if item.duration_minutes is not None else float("inf")
                    )
                    best = options[0]

                    return RouteComparisonResponse(
                        origin=origin,
                        destination=destination,
                        origin_coords=origin_coords,
                        destination_coords=destination_coords,
                        distance_km=best.distance_km,
                        options=options,
                        multi_modal_routes=[],
                        fastest_option=best.route_name,
                        cheapest_option=None,
                        recommended_option=best.route_name,
                        toll_total_estimate=None,
                        ai_route_advice=(
                            "Road routes are provided by Google Routes API. "
                            "Durations are traffic-unaware estimates. "
                            "Fares and toll costs are unavailable."
                        ),
                        provider="google_routes_api",
                        data_verified=True,
                    )

                logger.warning("Google Routes returned no routes; trying OSRM.")

            except (httpx.HTTPError, ValueError, RuntimeError) as exc:
                logger.warning("Google Routes unavailable; trying OSRM: %s", exc)

        return cls._osrm_route(
            origin, destination, origin_coords, destination_coords
        )
