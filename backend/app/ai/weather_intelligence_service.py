from typing import List, Dict, Any
from app.ai.gemini_client import gemini_client
from app.schemas.weather import CurrentWeather, DailyForecast, SevereAlert

class WeatherIntelligenceService:
    """
    Module 5: Weather Intelligence Service
    Generates smart packing suggestions, evaluates weather conditions,
    and produces severe weather notifications.
    """
    @classmethod
    def generate_weather_insights(
        cls,
        destination: str,
        current: CurrentWeather,
        forecast: List[DailyForecast]
    ) -> Dict[str, Any]:
        temp = current.temperature_c
        max_rain_prob = max([f.precipitation_probability for f in forecast]) if forecast else 0
        avg_max_temp = sum([f.temp_max_c for f in forecast]) / len(forecast) if forecast else temp

        # Packing suggestions
        packing_items: List[str] = ["Valid Photo ID & digital copies", "Universal power adapter & power bank"]

        if temp < 15:
            packing_items.extend(["Thermal innerwear", "Warm woolen fleece/jacket", "Beanie & gloves", "Lip balm and moisturizer"])
        elif temp > 30:
            packing_items.extend(["Light breathable cotton/linen clothes", "UV protection sunglasses", "Sunscreen SPF 50+", "Wide-brimmed sun hat", "Electrolyte hydration sachets"])
        else:
            packing_items.extend(["Comfortable walking sneakers", "Light cardigan or windbreaker", "Casual everyday wear"])

        if max_rain_prob > 30:
            packing_items.extend(["Compact travel umbrella", "Water-resistant shoes", "Waterproof dry bag/pouch for electronics", "Quick-dry poncho"])

        # Severe alerts
        alerts: List[SevereAlert] = []
        if max_rain_prob > 70:
            alerts.append(SevereAlert(
                headline=f"Heavy Rain & Thunderstorm Advisory for {destination}",
                severity="Moderate",
                description="Elevated chance of intense localized showers over the next 48 hours. Potential waterlogging on primary city avenues.",
                effective="Current",
                expires="48 Hours",
                recommended_action="Carry a sturdy umbrella, avoid low-lying underpasses, and buffer airport/rail transit times."
            ))
        elif temp > 40:
            alerts.append(SevereAlert(
                headline=f"Heat Wave Alert for {destination}",
                severity="Severe",
                description=f"Daytime temperatures projected to reach {round(avg_max_temp, 1)}°C with high heat index.",
                effective="11:00 AM - 04:00 PM Daily",
                expires="Ongoing",
                recommended_action="Stay hydrated, plan indoor museum tours during peak afternoon, and consume coconut water or electrolytes."
            ))

        # AI summary advice
        advice = f"Weather in {destination} is currently {current.condition} at {round(temp, 1)}°C (feels like {round(current.feels_like_c, 1)}°C). "
        if max_rain_prob > 40:
            advice += f"There is an active rain probability up to {max_rain_prob}%. Pack rain gear and plan indoor alternatives for rainy afternoons."
        elif temp > 32:
            advice += "Expect warm sunshine throughout the day. Schedule outdoor monuments early morning or during twilight golden hours."
        else:
            advice += "Ideal pleasant conditions for sightseeing, walking tours, and rooftop dining!"

        return {
            "ai_recommendations": advice,
            "packing_suggestions": packing_items,
            "alerts": alerts
        }
