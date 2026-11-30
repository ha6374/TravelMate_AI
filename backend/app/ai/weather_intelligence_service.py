from typing import List, Dict, Any

from app.schemas.weather import CurrentWeather, DailyForecast


class WeatherIntelligenceService:
    """Generate travel suggestions from available forecast data."""

    @classmethod
    def generate_weather_insights(
        cls,
        destination: str,
        current: CurrentWeather,
        forecast: List[DailyForecast],
    ) -> Dict[str, Any]:
        temp = current.temperature_c

        rain_values = [
            item.precipitation_probability
            for item in forecast
            if item.precipitation_probability is not None
        ]
        max_rain_prob = max(rain_values) if rain_values else None

        max_temps = [item.temp_max_c for item in forecast]
        avg_max_temp = sum(max_temps) / len(max_temps) if max_temps else temp

        packing_items: List[str] = [
            "Valid Photo ID & digital copies",
            "Universal power adapter & power bank",
        ]

        if temp < 15:
            packing_items.extend([
                "Thermal innerwear",
                "Warm woolen fleece/jacket",
                "Beanie & gloves",
                "Lip balm and moisturizer",
            ])
        elif temp > 30:
            packing_items.extend([
                "Light breathable cotton/linen clothes",
                "UV protection sunglasses",
                "Sunscreen SPF 50+",
                "Wide-brimmed sun hat",
                "Electrolyte hydration sachets",
            ])
        else:
            packing_items.extend([
                "Comfortable walking sneakers",
                "Light cardigan or windbreaker",
                "Casual everyday wear",
            ])

        if max_rain_prob is not None and max_rain_prob > 30:
            packing_items.extend([
                "Compact travel umbrella",
                "Water-resistant shoes",
                "Waterproof dry bag/pouch for electronics",
                "Quick-dry poncho",
            ])

        advice = (
            f"Weather in {destination} is currently {current.condition} "
            f"at {round(temp, 1)}°C (feels like "
            f"{round(current.feels_like_c, 1)}°C). "
        )

        if max_rain_prob is not None and max_rain_prob > 40:
            advice += (
                f"The forecast shows a maximum precipitation probability "
                f"of {max_rain_prob}%. Consider carrying rain gear and "
                "keeping an indoor alternative."
            )
        elif temp > 32:
            advice += (
                f"Warm conditions are expected. The average forecast daily "
                f"high is {round(avg_max_temp, 1)}°C. Consider scheduling "
                "outdoor activities during cooler hours."
            )
        elif max_rain_prob is None:
            advice += (
                "Rain probability data is unavailable, so check the latest "
                "local forecast before outdoor activities."
            )
        else:
            advice += (
                "Use the daily forecast to choose suitable sightseeing "
                "times and check local conditions before travelling."
            )

        return {
            "ai_recommendations": advice,
            "packing_suggestions": packing_items,
            "alerts": [],
        }
