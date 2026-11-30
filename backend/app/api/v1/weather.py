from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from app.schemas.weather import (
    WeatherForecastResponse,
    DestinationWeatherComparison,
)
from app.integrations.open_meteo import OpenMeteoService

router = APIRouter(prefix="/weather", tags=["Weather Intelligence"])


def handle_weather_error(exc: Exception):
    if isinstance(exc, ValueError):
        raise HTTPException(status_code=422, detail=str(exc))

    raise HTTPException(
        status_code=503,
        detail=str(exc) or "Weather service is temporarily unavailable.",
    )


@router.get("/forecast", response_model=WeatherForecastResponse)
async def get_weather_forecast(
    destination: Optional[str] = Query(default="Jaipur, Rajasthan"),
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
):
    if (latitude is None) != (longitude is None):
        raise HTTPException(
            status_code=422,
            detail="Both latitude and longitude must be provided together.",
        )

    try:
        if latitude is None:
            lat, lng, dest_name = await OpenMeteoService.geocode_city(
                destination or "Jaipur"
            )
        else:
            lat, lng = latitude, longitude
            dest_name = destination or "Selected location"

        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            raise ValueError("Invalid latitude or longitude.")

        return await OpenMeteoService.get_forecast(lat, lng, dest_name)

    except (ValueError, RuntimeError) as exc:
        handle_weather_error(exc)


@router.get("/compare", response_model=DestinationWeatherComparison)
async def compare_weather(
    destination_a: str = "Jaipur",
    destination_b: str = "Goa",
):
    try:
        lat_a, lng_a, label_a = await OpenMeteoService.geocode_city(destination_a)
        lat_b, lng_b, label_b = await OpenMeteoService.geocode_city(destination_b)

        res_a = await OpenMeteoService.get_forecast(lat_a, lng_a, label_a)
        res_b = await OpenMeteoService.get_forecast(lat_b, lng_b, label_b)

        diff_temp = res_a.current.temperature_c - res_b.current.temperature_c

        if diff_temp == 0:
            temperature_comparison = "currently has the same temperature as"
        else:
            temperature_comparison = (
                f"is currently {abs(round(diff_temp, 1))}°C "
                f"{'warmer' if diff_temp > 0 else 'cooler'} than"
            )

        verdict = (
            f"{label_a} {temperature_comparison} {label_b}. "
            f"Humidity is {res_a.current.humidity_percent}% in {label_a} "
            f"and {res_b.current.humidity_percent}% in {label_b}. "
            "Compare the forecasts and local conditions before choosing."
        )

        return DestinationWeatherComparison(
            destination_a=res_a,
            destination_b=res_b,
            ai_verdict=verdict,
        )

    except (ValueError, RuntimeError) as exc:
        handle_weather_error(exc)
