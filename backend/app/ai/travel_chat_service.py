from typing import Dict, Any, List, Optional
from app.ai.gemini_client import gemini_client


class TravelChatService:
    """
    Gemini-powered travel conversation service.
    Intent detection provides context only; it does not claim external tools
    were called or that live information was retrieved.
    """

    SYSTEM_PROMPT = """
You are TravelMate AI, a helpful travel assistant.

Guidelines:
1. Answer accurately, clearly, and respectfully.
2. Support the requested language, including English, Hindi and Hinglish.
3. Understand Indian travel contexts, including local transport and food.
4. Never invent restaurant names, ratings, distances, opening hours,
   prices, routes, schedules, weather conditions, hospitals or live alerts.
5. You do not have direct access to live Maps, weather, transport or emergency
   service data in this chat. Never claim that you searched or verified them.
6. For nearby places, direct users to the Nearby Discovery feature.
7. For live weather, direct users to Weather Intelligence.
8. For route comparisons, direct users to Route Intelligence.
9. For immediate danger in India, advise the user to call 112 directly.
   Do not claim that an SOS alert has been dispatched.
10. Keep responses concise, practical and voice-friendly.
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
        intent = "general_query"

        if any(w in msg_lower for w in [
            "vegetarian", "restaurant", "food", "eat", "cafe", "dhaba"
        ]):
            intent = "nearby_food"
        elif any(w in msg_lower for w in [
            "emergency", "sos", "police", "hospital", "doctor",
            "unsafe", "danger"
        ]):
            intent = "safety_alert"
        elif any(w in msg_lower for w in [
            "weather", "rain", "temperature", "forecast", "packing"
        ]):
            intent = "weather_info"
        elif any(w in msg_lower for w in [
            "route", "train", "flight", "bus", "metro", "toll",
            "fare", "travel time"
        ]):
            intent = "route_intelligence"

        context_lines = [f"Requested language: {language}"]

        if current_destination:
            context_lines.append(
                f"Current trip destination: {current_destination}"
            )

        if user_coords:
            context_lines.append(
                "User-provided coordinates: "
                f"{user_coords.get('latitude')}, "
                f"{user_coords.get('longitude')}"
            )

        recent_dialogue = "\\n".join(
            f"{m.get('role', 'user')}: {m.get('content', '')}"
            for m in history[-6:]
        )

        prompt = f"""
{cls.SYSTEM_PROMPT}

Conversation context:
{chr(10).join(context_lines)}

Recent conversation:
{recent_dialogue}

Detected topic: {intent}

User message:
{user_message}

Respond in the requested language. Be honest about information you
cannot access. Do not pretend to have called external services.
"""

        ai_reply = gemini_client.generate_text(prompt)

        if not ai_reply or not ai_reply.strip():
            raise RuntimeError(
                "AI chat is temporarily unavailable. Please check the "
                "Gemini API configuration and try again."
            )

        return {
            "reply": ai_reply.strip(),
            "intent": intent,
            "language": language,
            "metadata": {}
        }
