import json
from datetime import datetime, timedelta
from typing import Dict, Any

from app.ai.gemini_client import gemini_client
from app.schemas.trip import TripPlanGenerateRequest


class TravelPlanningService:
    """
    Generates date-aware AI itineraries.
    Unverified places, coordinates and prices are never presented as verified.
    """

    @staticmethod
    def _validate_dates(start_date: str, end_date: str) -> int:
        try:
            start = datetime.strptime(start_date, "%Y-%m-%d").date()
            end = datetime.strptime(end_date, "%Y-%m-%d").date()
        except (TypeError, ValueError):
            raise ValueError("Dates must use YYYY-MM-DD format")

        if end < start:
            raise ValueError("End date cannot be before start date")

        days = (end - start).days + 1
        if days > 30:
            raise ValueError("A single itinerary cannot exceed 30 days")

        return days

    @staticmethod
    def _validate_itinerary(
        result: Dict[str, Any],
        req: TripPlanGenerateRequest,
        days_count: int
    ) -> Dict[str, Any]:
        if not isinstance(result, dict):
            raise RuntimeError("AI returned an invalid itinerary")

        days = result.get("days")
        if not isinstance(days, list) or len(days) != days_count:
            raise RuntimeError("AI itinerary does not match the requested trip duration")

        expected_start = datetime.strptime(req.start_date, "%Y-%m-%d").date()

        for index, day in enumerate(days):
            if not isinstance(day, dict):
                raise RuntimeError("AI returned an invalid itinerary day")

            expected_date = (expected_start + timedelta(days=index)).isoformat()

            day["day_number"] = index + 1
            day["date"] = expected_date

            activities = day.get("activities", [])
            if not isinstance(activities, list):
                raise RuntimeError("AI returned invalid activities")

            for activity in activities:
                if not isinstance(activity, dict):
                    raise RuntimeError("AI returned an invalid activity")

                title = activity.get("title")
                if not isinstance(title, str) or not title.strip():
                    raise RuntimeError("Every generated activity must have a valid title.")

                activity["title"] = title.strip()

                # AI suggestions are not verified Google Places records.
                activity["latitude"] = None
                activity["longitude"] = None
                activity["location_verified"] = False
                activity["location_source"] = None

                # LLM-generated prices are not live provider quotes.
                activity["estimated_cost"] = None
                activity["price_source"] = None
                activity["price_is_live"] = False

        result["destination"] = req.destination.strip()
        result["budget"] = req.budget
        result["budget_currency"] = req.budget_currency
        result["party_type"] = req.party_type
        result["group_size"] = req.group_size
        result["notes"] = req.notes
        result["recommended_duration_days"] = days_count
        result["estimated_total_cost"] = None
        result["cost_note"] = (
            "Live prices have not been verified. Activity and trip costs "
            "will be available only when supported pricing sources provide them."
        )
        result["location_note"] = (
            "AI-suggested places are not yet verified against Google Places. "
            "Coordinates are intentionally unavailable until verification."
        )

        return result

    @staticmethod
    def generate_itinerary(req: TripPlanGenerateRequest) -> Dict[str, Any]:
        days_count = TravelPlanningService._validate_dates(
            req.start_date,
            req.end_date
        )

        prompt = f"""
Create a practical travel itinerary using the following user requirements.

Destination: {req.destination}
Start date: {req.start_date}
End date: {req.end_date}
Number of days: {days_count}
Party type: {req.party_type}
Group size: {req.group_size}
Total budget: {req.budget_currency} {req.budget}
Interests: {", ".join(req.interests)}
Dietary preference: {req.dietary}
Pace: {req.pace}
Additional notes: {req.notes or "None"}

Return ONLY a valid JSON object with this structure:

{{
  "title": "Trip title",
  "destination": "{req.destination}",
  "trip_highlights": ["highlight"],
  "smart_tips": ["practical tip"],
  "days": [
    {{
      "day_number": 1,
      "date": "{req.start_date}",
      "theme": "Day theme",
      "summary": "Day overview",
      "activities": [
        {{
          "title": "Activity title",
          "description": "Activity details",
          "time_slot": "Morning",
          "location_name": "Suggested real-world place name",
          "category": "sightseeing",
          "duration_hours": 2
        }}
      ]
    }}
  ]
}}

Rules:
- Return exactly {days_count} days.
- Use the exact requested dates in chronological order.
- Suggest specific places only when reasonably confident they exist.
- Never invent addresses, coordinates, phone numbers, ratings or opening hours.
- Do not generate latitude or longitude.
- Do not invent ticket prices, hotel rates, transport fares or total costs.
- Do not claim that a place is open, available or booked.
- Respect the dietary preference and group size.
- Keep the itinerary realistic for the requested pace and budget.
- Do not silently change the destination or dates.
"""

        system_instruction = (
            "You are TravelMate AI's travel planning assistant. "
            "Create useful, realistic travel suggestions. Never fabricate "
            "verified facts, coordinates, prices, bookings or live availability. "
            "Return valid JSON only."
        )

        try:
            ai_result = gemini_client.generate_json(
                prompt,
                system_instruction
            )
        except Exception as exc:
            raise RuntimeError(
                "AI itinerary generation is currently unavailable"
            ) from exc

        if not ai_result:
            raise RuntimeError(
                "AI itinerary generation is unavailable. No fabricated fallback was generated."
            )

        return TravelPlanningService._validate_itinerary(
            ai_result,
            req,
            days_count
        )

    @staticmethod
    def modify_itinerary(
        current_plan: Dict[str, Any],
        instruction: str
    ) -> Dict[str, Any]:
        if not isinstance(current_plan, dict):
            raise ValueError("A valid current itinerary is required")

        if not isinstance(instruction, str) or not instruction.strip():
            raise ValueError("A valid modification instruction is required")

        original_days = current_plan.get("days")
        original_destination = current_plan.get("destination")

        if not isinstance(original_destination, str) or not original_destination.strip():
            raise ValueError("The current itinerary has no valid destination")

        if not isinstance(original_days, list) or not original_days or len(original_days) > 30:
            raise ValueError("The current itinerary must contain between 1 and 30 days")

        original_dates = []

        try:
            for day in original_days:
                if not isinstance(day, dict):
                    raise ValueError("Invalid itinerary day")

                parsed = datetime.strptime(day.get("date"), "%Y-%m-%d").date()
                original_dates.append(parsed)
        except (TypeError, ValueError):
            raise ValueError("The current itinerary contains invalid dates")

        if any(
            original_dates[i] != original_dates[0] + timedelta(days=i)
            for i in range(len(original_dates))
        ):
            raise ValueError("The current itinerary dates must be consecutive")

        prompt = f"""
Current itinerary:
{json.dumps(current_plan, ensure_ascii=False, indent=2)}

User modification:
{instruction}

Return the complete modified itinerary as valid JSON.
Modify activities and schedule according to the user's request.

Preserve the original destination and exact trip dates.
Do not add or remove itinerary days.
Never invent verified coordinates, addresses, prices, ratings,
opening hours or booking confirmations.
Keep unverified location coordinates and prices null.
"""

        try:
            updated = gemini_client.generate_json(
                prompt,
                "You are a careful travel itinerary editor. Return valid JSON only."
            )
        except Exception as exc:
            raise RuntimeError("AI itinerary modification is unavailable") from exc

        if not isinstance(updated, dict):
            raise RuntimeError("AI returned an invalid modified itinerary")

        days = updated.get("days")

        if not isinstance(days, list) or len(days) != len(original_dates):
            raise RuntimeError("Modified itinerary must preserve the original number of days")

        for index, day in enumerate(days):
            if not isinstance(day, dict):
                raise RuntimeError("AI returned an invalid itinerary day")

            activities = day.get("activities")

            if not isinstance(activities, list):
                raise RuntimeError("AI returned invalid activities")

            day["day_number"] = index + 1
            day["date"] = original_dates[index].isoformat()

            for activity in activities:
                if not isinstance(activity, dict):
                    raise RuntimeError("AI returned an invalid activity")

                title = activity.get("title")
                if not isinstance(title, str) or not title.strip():
                    raise RuntimeError("Every activity must have a valid title")

                activity["title"] = title.strip()
                activity["latitude"] = None
                activity["longitude"] = None
                activity["location_verified"] = False
                activity["location_source"] = None
                activity["estimated_cost"] = None
                activity["price_source"] = None
                activity["price_is_live"] = False

        updated["destination"] = original_destination
        updated["estimated_total_cost"] = None
        updated["cost_note"] = (
            "Live prices have not been verified. No actual booking price is available."
        )
        updated["location_note"] = (
            "AI-suggested places are not verified against Google Places. "
            "Coordinates are unavailable until verification."
        )

        return updated
