from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from app.schemas.weather import WeatherForecastResponse, DestinationWeatherComparison
from app.integrations.open_meteo import OpenMeteoService

router = APIRouter(prefix="/weather", tags=["Weather Intelligence"])

@router.get("/forecast", response_model=WeatherForecastResponse)
async def get_weather_forecast(
    destination: Optional[str] = "Jaipur, Rajasthan",
    latitude: Optional[float] = None,
    longitude: Optional[float] = None
):
    """
    Module 5: Returns live weather metrics, 7-day forecast, rain predictions,
    severe alerts, AI recommendations, and smart packing suggestions.
    Powered by Open-Meteo free tier.
    """
    lat, lng = latitude, longitude
    dest_name = destination

    if lat is None or lng is None:
        lat, lng, dest_name = await OpenMeteoService.geocode_city(destination or "Jaipur")

    res = await OpenMeteoService.get_forecast(lat, lng, dest_name)
    return res

@router.get("/compare", response_model=DestinationWeatherComparison)
async def compare_weather(
    destination_a: str = "Jaipur",
    destination_b: str = "Goa"
):
    """
    Module 5: Side-by-side meteorological comparison of two destinations
    with AI travel suitability verdict.
    """
    lat_a, lng_a, label_a = await OpenMeteoService.geocode_city(destination_a)
    lat_b, lng_b, label_b = await OpenMeteoService.geocode_city(destination_b)

    res_a = await OpenMeteoService.get_forecast(lat_a, lng_a, label_a)
    res_b = await OpenMeteoService.get_forecast(lat_b, lng_b, label_b)

    diff_temp = res_a.current.temperature_c - res_b.current.temperature_c
    verdict = (
        f"{label_a} is currently {abs(round(diff_temp, 1))}°C {'warmer' if diff_temp > 0 else 'cooler'} than {label_b}. "
        f"If you prefer mild, dry conditions for sightseeing, {label_a if res_a.current.humidity_percent < res_b.current.humidity_percent else label_b} is favored."
    )

    return DestinationWeatherComparison(
        destination_a=res_a,
        destination_b=res_b,
        ai_verdict=verdict
    )
