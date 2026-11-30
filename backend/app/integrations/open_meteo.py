import httpx
import logging
from datetime import date
from typing import Tuple, List, Optional

from app.schemas.weather import (
    CurrentWeather,
    DailyForecast,
    WeatherForecastResponse,
)
from app.ai.weather_intelligence_service import WeatherIntelligenceService

logger = logging.getLogger("travelmate.open_meteo")


WMO_WEATHER_CODES = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail",
}


class OpenMeteoService:
    BASE_URL = "https://api.open-meteo.com/v1/forecast"
    GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"

    INDIAN_CITIES = {
        "goa", "jaipur", "mumbai", "delhi", "new delhi",
        "varanasi", "bangalore", "bengaluru", "manali",
        "kochi", "kerala", "indore", "jabalpur",
        "agra", "udaipur", "pune", "hyderabad",
        "chennai", "kolkata", "ahmedabad",
    }

    @classmethod
    async def geocode_city(cls, city: str) -> Tuple[float, float, str]:
        """Resolve a destination without silently substituting another city."""

        if not city or not city.strip():
            raise ValueError("Destination cannot be empty.")

        query = city.strip()
        normalized = query.lower()

        params = {
            "name": query,
            "count": 10,
            "language": "en",
            "format": "json",
        }

        # Resolve common Indian destinations within India.
        if normalized in cls.INDIAN_CITIES or "india" in normalized:
            params["countryCode"] = "IN"

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(cls.GEOCODE_URL, params=params)
                response.raise_for_status()
                data = response.json()

            results = data.get("results") or []

            if not results:
                raise ValueError(
                    f"Could not identify destination '{query}'. "
                    "Please enter a more specific city name."
                )

            candidates = results

            # Prevent ambiguous Goa from resolving to Genoa, Italy.
            if normalized == "goa":
                indian_results = [
                    item for item in results
                    if item.get("country_code") == "IN"
                ]
                if indian_results:
                    candidates = indian_results

            selected = candidates[0]

            latitude = selected.get("latitude")
            longitude = selected.get("longitude")

            if latitude is None or longitude is None:
                raise ValueError("Geocoding returned invalid coordinates.")

            latitude = float(latitude)
            longitude = float(longitude)

            if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
                raise ValueError("Geocoding returned out-of-range coordinates.")

            country = selected.get("country", "")
            admin = selected.get("admin1", "")
            name = selected.get("name", query)

            label_parts = [name]
            if admin and admin.lower() != name.lower():
                label_parts.append(admin)
            if country and country.lower() not in [
                part.lower() for part in label_parts
            ]:
                label_parts.append(country)

            return (
                latitude,
                longitude,
                ", ".join(label_parts),
            )

        except ValueError:
            raise
        except httpx.HTTPError as exc:
            logger.error("Geocoding provider error for %s: %s", query, exc)
            raise RuntimeError(
                "Weather location service is temporarily unavailable."
            ) from exc
        except Exception as exc:
            logger.exception("Unexpected geocoding error for %s", query)
            raise RuntimeError(
                "Unable to resolve the requested destination."
            ) from exc

    @classmethod
    async def get_forecast(
        cls,
        lat: float,
        lng: float,
        destination_name: str,
    ) -> WeatherForecastResponse:
        """Fetch real forecast data. Never return a fabricated forecast."""

        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            raise ValueError("Invalid latitude or longitude.")

        params = {
            "latitude": lat,
            "longitude": lng,
            "current": (
                "temperature_2m,relative_humidity_2m,"
                "apparent_temperature,is_day,precipitation,"
                "weather_code,wind_speed_10m,uv_index"
            ),
            "daily": (
                "weather_code,temperature_2m_max,temperature_2m_min,"
                "precipitation_sum,precipitation_probability_max"
            ),
            "timezone": "auto",
            "forecast_days": 7,
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get(cls.BASE_URL, params=params)
                response.raise_for_status()
                data = response.json()

            current_raw = data.get("current")
            daily_raw = data.get("daily")

            if not current_raw or not daily_raw:
                raise RuntimeError("Weather provider returned incomplete data.")

            required_current = [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "weather_code",
                "wind_speed_10m",
            ]

            if any(current_raw.get(key) is None for key in required_current):
                raise RuntimeError("Current weather data is incomplete.")

            code = int(current_raw["weather_code"])

            current = CurrentWeather(
                temperature_c=round(float(current_raw["temperature_2m"]), 1),
                feels_like_c=round(float(current_raw["apparent_temperature"]), 1),
                humidity_percent=int(current_raw["relative_humidity_2m"]),
                wind_speed_kmh=round(float(current_raw["wind_speed_10m"]), 1),
                condition=WMO_WEATHER_CODES.get(code, "Unknown conditions"),
                condition_code=code,
                is_day=bool(current_raw.get("is_day", 0)),
                uv_index=(
                    round(float(current_raw["uv_index"]), 1)
                    if current_raw.get("uv_index") is not None
                    else None
                ),
                air_quality=None,
            )

            dates = daily_raw.get("time") or []
            max_temps = daily_raw.get("temperature_2m_max") or []
            min_temps = daily_raw.get("temperature_2m_min") or []
            probabilities = daily_raw.get("precipitation_probability_max") or []
            rain_sums = daily_raw.get("precipitation_sum") or []
            codes = daily_raw.get("weather_code") or []

            if not dates:
                raise RuntimeError("Daily forecast data is unavailable.")

            daily_forecast: List[DailyForecast] = []

            for i, forecast_date in enumerate(dates[:7]):
                if (
                    i >= len(max_temps)
                    or i >= len(min_temps)
                    or max_temps[i] is None
                    or min_temps[i] is None
                ):
                    continue

                day_code = int(codes[i]) if i < len(codes) and codes[i] is not None else -1

                parsed_date = date.fromisoformat(forecast_date)

                daily_forecast.append(
                    DailyForecast(
                        date=forecast_date,
                        day_name=parsed_date.strftime("%A"),
                        temp_max_c=round(float(max_temps[i]), 1),
                        temp_min_c=round(float(min_temps[i]), 1),
                        precipitation_probability=(
                            int(probabilities[i])
                            if i < len(probabilities) and probabilities[i] is not None
                            else None
                        ),
                        rain_sum_mm=(
                            round(float(rain_sums[i]), 1)
                            if i < len(rain_sums) and rain_sums[i] is not None
                            else None
                        ),
                        weather_description=WMO_WEATHER_CODES.get(
                            day_code, "Unknown conditions"
                        ),
                        icon_code=str(day_code),
                    )
                )

            if not daily_forecast:
                raise RuntimeError("No valid daily forecast data was returned.")

            insights = WeatherIntelligenceService.generate_weather_insights(
                destination_name,
                current,
                daily_forecast,
            )

            return WeatherForecastResponse(
                destination=destination_name,
                latitude=lat,
                longitude=lng,
                current=current,
                daily_forecast=daily_forecast,
                alerts=insights["alerts"],
                ai_recommendations=insights["ai_recommendations"],
                packing_suggestions=insights["packing_suggestions"],
            )

        except httpx.HTTPError as exc:
            logger.error("Open-Meteo forecast request failed: %s", exc)
            raise RuntimeError(
                "Live weather provider is temporarily unavailable."
            ) from exc
        except RuntimeError:
            raise
        except Exception as exc:
            logger.exception("Weather forecast processing failed")
            raise RuntimeError(
                "Unable to retrieve reliable weather information."
            ) from exc
