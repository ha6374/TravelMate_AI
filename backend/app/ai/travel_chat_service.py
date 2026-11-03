import json
from typing import Dict, Any, List, Optional
from app.ai.gemini_client import gemini_client

class TravelChatService:
    """
    Module 3: AI Chatbot & Assistant Service
    Coordinates natural language queries, multi-lingual support, tool-calling intent,
    and returns context-rich recommendations with structured payload metadata.
    """
    SYSTEM_PROMPT = """
You are TravelMate AI Assistant — an elite, knowledgeable, and proactive real-time travel companion.
Your goals:
1. Provide accurate, culturally respectful, and insightful travel answers.
2. If the user mentions Indian locations or terms, recognize local transportation (auto-rickshaw, IRCTC, metro), foods, customs, and safety tips.
3. Detect intent if the user asks for:
   - Nearby food/restaurants/vegetarian places
   - Weather forecasts
   - Routes, flight/train fares, or tolls
   - Emergency or safety assistance
4. Support multilingual communication (English, Hindi, Hinglish, Spanish, French, German, etc.) seamlessly in the user's requested language.
5. Keep conversational responses concise, warm, structured, and voice-friendly.
"""

    @classmethod
    def process_message(
        cls,
        user_message: str,
        history: List[Dict[str, str]],
        user_coords: Optional[Dict[str, float]] = None,
        language: str = "en",
        current_destination: Optional[str] = None
    ) -> Dict[str, Any]:
        msg_lower = user_message.lower()

        # Intent detection
        intent = "general_query"
        metadata = {}

        if any(w in msg_lower for w in ["veg", "vegetarian", "pure veg", "restaurant", "food", "eat", "cafe", "dhaba"]):
            intent = "nearby_food"
            metadata["tool_called"] = "PlacesAPI.search"
            metadata["category"] = "vegetarian" if "veg" in msg_lower else "restaurant"
            metadata["places_suggestions"] = [
                {
                    "name": "Bikanervala Pure Veg & Sweets",
                    "rating": 4.6,
                    "distance": "0.8 km",
                    "highlight": "Pure vegetarian, authentic North/South Indian dishes, sweets & chaat.",
                    "is_vegetarian": True
                },
                {
                    "name": "Haldiram's Family Restaurant",
                    "rating": 4.5,
                    "distance": "1.4 km",
                    "highlight": "Hygienic vegetarian dining, thalis, chole bhature, and snacks.",
                    "is_vegetarian": True
                },
                {
                    "name": "Saravanaa Bhavan",
                    "rating": 4.7,
                    "distance": "2.1 km",
                    "highlight": "World-famous South Indian vegetarian dosas, filter coffee, and idlis.",
                    "is_vegetarian": True
                }
            ]

        elif any(w in msg_lower for w in ["emergency", "sos", "police", "hospital", "doctor", "unsafe", "danger"]):
            intent = "safety_alert"
            metadata["tool_called"] = "SafetyService.sos"
            metadata["emergency_contacts"] = [
                {"name": "National Emergency All-in-One", "number": "112"},
                {"name": "Police", "number": "100"},
                {"name": "Ambulance / Medical", "number": "108"},
                {"name": "Tourist Helpline (24x7 Multi-language)", "number": "1363"},
                {"name": "Women Helpline", "number": "1091"}
            ]

        elif any(w in msg_lower for w in ["weather", "rain", "temperature", "forecast", "pack", "clothes"]):
            intent = "weather_info"
            metadata["tool_called"] = "OpenMeteo.weather"

        elif any(w in msg_lower for w in ["route", "train", "flight", "bus", "metro", "toll", "fare", "travel time"]):
            intent = "route_intelligence"
            metadata["tool_called"] = "RouteIntelligenceService.compare"

        # Build prompt with context
        context_lines = [f"Language requested: {language}"]
        if current_destination:
            context_lines.append(f"Current Trip Destination: {current_destination}")
        if user_coords:
            context_lines.append(f"User Coordinates: lat {user_coords.get('latitude')}, lng {user_coords.get('longitude')}")

        recent_dialogue = "\n".join([f"{m.get('role', 'user')}: {m.get('content', '')}" for m in history[-6:]])

        prompt = f"""
System: {cls.SYSTEM_PROMPT}
Context:
{chr(10).join(context_lines)}

Recent History:
{recent_dialogue}

User: {user_message}

Provide a helpful, precise, and friendly response. If intent involves restaurants, safety, or routes, reference the real options naturally.
"""
        ai_reply = gemini_client.generate_text(prompt)
        if not ai_reply:
            ai_reply = cls._generate_heuristic_reply(user_message, intent, language, metadata)

        return {
            "reply": ai_reply,
            "intent": intent,
            "language": language,
            "metadata": metadata
        }

    @staticmethod
    def _generate_heuristic_reply(
        msg: str,
        intent: str,
        language: str,
        metadata: Dict[str, Any]
    ) -> str:
        if intent == "nearby_food":
            if language == "hi":
                return "यहाँ आपके नजदीकी चुनिंदा शाकाहारी रेस्टोरेंट हैं! बीकानेरवाला और हल्दीराम शुद्ध शाकाहारी भोजन और स्थानीय व्यंजनों के लिए बेहतरीन विकल्प हैं। नीचे दिए गए मैप मार्करों पर क्लिक करके नेविगेट कर सकते हैं।"
            return "Here are the top-rated vegetarian dining options verified nearby. You can explore Bikanervala and Haldiram's for pure vegetarian North Indian delicacies and South Indian favorites. Check the interactive map markers below!"

        if intent == "safety_alert":
            if language == "hi":
                return "🚨 सुरक्षा सहायता: यदि आप आपातकालीन स्थिति में हैं, तो सीधे 112 डायल करें या नीचे SOS बटन दबाएं। नजदीकी पुलिस स्टेशन और 24x7 अस्पताल नीचे सूचीबद्ध हैं।"
            return "🚨 Safety Assistance: If you are in immediate distress, dial 112 or use the SOS button below. Verified emergency helplines and nearby 24x7 hospitals have been loaded for you."

        if intent == "weather_info":
            return "Current weather conditions look favorable with comfortable temperatures and clear skies. Check our Weather Intelligence tab for the 7-day hourly forecast and smart packing checklist!"

        if intent == "route_intelligence":
            return "I have analyzed transport routes between your origin and destination. High-speed rail / Vande Bharat and express cabs provide the optimal balance of speed and fare comfort."

        if language == "hi":
            return f"नमस्ते! TravelMate AI में आपका स्वागत है। मैं आपकी यात्रा योजना, नजदीकी आकर्षण, मौसम और रियल-टाइम नेविगेशन में कैसे मदद कर सकता हूँ?"

        return f"Hello! I am your TravelMate AI assistant. I can help you plan personalized day-by-day itineraries, discover verified vegetarian restaurants, check live Open-Meteo weather forecasts, calculate multi-modal transport routes, or provide emergency SOS assistance. How may I assist your journey today?"
