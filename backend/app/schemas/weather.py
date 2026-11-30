from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class CurrentWeather(BaseModel):
    temperature_c: float
    feels_like_c: float
    humidity_percent: int
    wind_speed_kmh: float
    condition: str
    condition_code: int
    is_day: bool
    uv_index: Optional[float] = None
    air_quality: Optional[str] = None

class DailyForecast(BaseModel):
    date: str
    day_name: str
    temp_max_c: float
    temp_min_c: float
    precipitation_probability: Optional[int] = None
    rain_sum_mm: Optional[float] = None
    weather_description: str
    icon_code: str

class SevereAlert(BaseModel):
    headline: str
    severity: str  # Moderate, Severe, Extreme
    description: str
    effective: str
    expires: str
    recommended_action: str

class WeatherForecastResponse(BaseModel):
    destination: str
    latitude: float
    longitude: float
    current: CurrentWeather
    daily_forecast: List[DailyForecast]
    alerts: List[SevereAlert]
    ai_recommendations: str
    packing_suggestions: List[str]

class DestinationWeatherComparison(BaseModel):
    destination_a: WeatherForecastResponse
    destination_b: WeatherForecastResponse
    ai_verdict: str
