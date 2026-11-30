import json
from datetime import datetime, timedelta
from typing import Dict, Any

from app.ai.travel_research_service import TravelResearchService
from app.schemas.trip import TripPlanGenerateRequest


class TravelPlanningService:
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
    def _attach_verified_places(result, research):
        places = research.get("places", [])
        for day in result.get("days", []):
            for activity in day.get("activities", []):
                match = TravelResearchService.match_place(
                    activity.get("location_name"), places
                )
                if match:
                    activity.update({
                        "location_name": match["name"],
                        "latitude": match["latitude"],
                        "longitude": match["longitude"],
                        "location_verified": True,
                        "location_source": match["source"],
                        "location_source_url": match["source_url"],
                        "location_address": match.get("address"),
                        "opening_hours": match.get("opening_hours"),
                        "website": match.get("website"),
                        "osm_id": match.get("osm_id"),
                    })
                else:
                    activity["latitude"] = None
                    activity["longitude"] = None
                    activity["location_verified"] = False
                    activity["location_source"] = None
                    activity["location_source_url"] = None
                    activity["location_address"] = None
                    activity["opening_hours"] = None
                    activity["website"] = None

                # No live admission, hotel or activity prices are available.
                activity["estimated_cost"] = None
                activity["price_source"] = None
                activity["price_is_live"] = False

    @staticmethod
    def _finalize(result, req, days_count, research):
        if not isinstance(result, dict):
            raise RuntimeError("AI returned an invalid itinerary")

        days = result.get("days")
        if not isinstance(days, list) or len(days) != days_count:
            raise RuntimeError("AI itinerary does not match the requested trip duration")

        expected_start = datetime.strptime(req.start_date, "%Y-%m-%d").date()

        for index, day in enumerate(days):
            if not isinstance(day, dict):
                raise RuntimeError("AI returned an invalid itinerary day")

            day["day_number"] = index + 1
            day["date"] = (expected_start + timedelta(days=index)).isoformat()

            if not isinstance(day.get("activities"), list):
                raise RuntimeError("AI returned invalid activities")

            for activity in day["activities"]:
                if not isinstance(activity, dict):
                    raise RuntimeError("AI returned an invalid activity")
                title = activity.get("title")
                if not isinstance(title, str) or not title.strip():
                    raise RuntimeError("Every activity must have a valid title")
                activity["title"] = title.strip()

        TravelPlanningService._attach_verified_places(result, research)

        result.update({
            "destination": req.destination.strip(),
            "resolved_destination": research.get("resolved_destination"),
            "budget": req.budget,
            "budget_currency": req.budget_currency,
            "party_type": req.party_type,
            "group_size": req.group_size,
            "notes": req.notes,
            "recommended_duration_days": days_count,
            "estimated_total_cost": None,
            "cost_note": (
                "Actual hotel, ticket, food and transport prices have not been "
                "verified. Your entered budget is a spending limit, not a price quote."
            ),
            "location_note": (
                "A place is marked verified only when it matches an OpenStreetMap "
                "record. Other suggestions have no verified coordinates."
            ),
            "research_sources": research.get("sources", []),
            "research_limitations": research.get("limitations", []),
            "weather": research.get("weather"),
            "research_places_count": len(research.get("places", [])),
            "route_provider": "OSRM / OpenStreetMap",
        })
        return result

    @staticmethod
    async def _attach_route_estimates(result):
        estimates = []
        for day in result.get("days", []):
            verified = [
                activity for activity in day.get("activities", [])
                if activity.get("location_verified")
                and activity.get("latitude") is not None
                and activity.get("longitude") is not None
            ]
            for origin, destination in zip(verified, verified[1:]):
                if len(estimates) >= 3:
                    break
                route = await TravelResearchService.route_between(
                    {
                        "latitude": origin["latitude"],
                        "longitude": origin["longitude"],
                    },
                    {
                        "latitude": destination["latitude"],
                        "longitude": destination["longitude"],
                    },
                )
                if route:
                    estimates.append({
                        "day_number": day.get("day_number"),
                        "from": origin.get("location_name"),
                        "to": destination.get("location_name"),
                        **route,
                    })
            if len(estimates) >= 3:
                break

        result["route_estimates"] = estimates
        result["route_note"] = (
            "Driving estimates from OSRM. They do not include live traffic "
            "and may differ from actual travel conditions."
        )
        return result

    @staticmethod
    async def generate_itinerary(req: TripPlanGenerateRequest) -> Dict[str, Any]:
        days_count = TravelPlanningService._validate_dates(
            req.start_date, req.end_date
        )

        research = await TravelResearchService.research_destination(req.destination)
        places = research.get("places", [])

        if not research.get("coordinates"):
            raise RuntimeError(
                "Could not identify this destination using the free location provider. "
                "Please enter a more specific city or destination."
            )

        prompt = f"""
Create a practical, personalized {days_count}-day travel itinerary.

USER REQUIREMENTS
Destination: {research.get('resolved_destination', req.destination)}
Dates: {req.start_date} to {req.end_date}
Party: {req.party_type}, {req.group_size} travellers
Budget: {req.budget_currency} {req.budget}
Interests: {", ".join(req.interests)}
Diet: {req.dietary}
Pace: {req.pace}
Notes: {req.notes or "None"}

RESEARCHED PLACE RECORDS (use exact names where possible):
{json.dumps(places[:100], ensure_ascii=False)}

LIVE WEATHER DATA:
{json.dumps(research.get("weather"), ensure_ascii=False)}

Return valid JSON only:
{{
"title": "Trip title",
"trip_highlights": ["highlight"],
"smart_tips": ["tip"],
"days": [
{{
"theme": "Theme",
"summary": "Overview",
"activities": [
{{
"title": "Activity title",
"description": "Useful details",
"time_slot": "Morning",
"location_name": "Exact researched place name",
"category": "sightseeing",
"duration_hours": 2
}}
]
}}
]
}}

RULES:
- Return exactly {days_count} days.
- Use only the supplied researched place names for specific real-world venues.
- Do not invent attractions, restaurants, hotels, addresses or coordinates.
- You may include general area/rest periods, but identify them as general suggestions.
- Respect the traveller count, dietary preference, interests and pace.
- Arrange nearby places sensibly; avoid unrealistic travel schedules.
- Never invent ticket prices, hotel prices, fares, ratings, opening hours or availability.
- Never claim that anything is booked or confirmed.
- Use weather data only when it applies to the requested dates.
- Do not change destination or dates.
"""

        ai_result = await TravelResearchService.generate_json(
            prompt,
            "You are a careful travel research and itinerary assistant. "
            "Use supplied research records, never fabricate facts, and return valid JSON only."
        )

        if not ai_result:
            raise RuntimeError(
                "Gemini AI is unavailable or its free-tier quota has been reached."
            )

        result = TravelPlanningService._finalize(
            ai_result, req, days_count, research
        )
        return await TravelPlanningService._attach_route_estimates(result)

    @staticmethod
    async def modify_itinerary(
        current_plan: Dict[str, Any], instruction: str
    ) -> Dict[str, Any]:
        if not isinstance(current_plan, dict):
            raise ValueError("A valid current itinerary is required")
        if not isinstance(instruction, str) or not instruction.strip():
            raise ValueError("A valid modification instruction is required")

        destination = current_plan.get("destination")
        original_days = current_plan.get("days")

        if not isinstance(destination, str) or not destination.strip():
            raise ValueError("The current itinerary has no valid destination")
        if not isinstance(original_days, list) or not original_days or len(original_days) > 30:
            raise ValueError("The current itinerary must contain between 1 and 30 days")

        dates = []
        try:
            for day in original_days:
                dates.append(datetime.strptime(day.get("date"), "%Y-%m-%d").date())
        except (TypeError, ValueError, AttributeError):
            raise ValueError("The current itinerary contains invalid dates")

        if any(dates[i] != dates[0] + timedelta(days=i) for i in range(len(dates))):
            raise ValueError("The current itinerary dates must be consecutive")

        research = await TravelResearchService.research_destination(destination)
        prompt = f"""
Current itinerary:
{json.dumps(current_plan, ensure_ascii=False)}

Available researched places:
{json.dumps(research.get("places", [])[:100], ensure_ascii=False)}

Current weather:
{json.dumps(research.get("weather"), ensure_ascii=False)}

User modification:
{instruction}

Return the complete updated itinerary as JSON.
Preserve the exact destination, dates and number of days.
Use exact names from researched places for real venues.
Never invent coordinates, prices, ratings, schedules or opening hours.
Keep unsupported facts null or unavailable.
"""

        updated = await TravelResearchService.generate_json(
            prompt,
            "You are a careful itinerary editor. Return valid JSON only."
        )

        if not isinstance(updated, dict):
            raise RuntimeError("AI itinerary modification is unavailable")

        if not isinstance(updated.get("days"), list) or len(updated["days"]) != len(dates):
            raise RuntimeError("Modified itinerary must preserve the original number of days")

        updated["destination"] = destination
        updated["budget"] = current_plan.get("budget")
        updated["budget_currency"] = current_plan.get("budget_currency", "INR")
        updated["party_type"] = current_plan.get("party_type", "solo")
        updated["group_size"] = current_plan.get("group_size", 1)
        updated["start_date"] = dates[0].isoformat()
        updated["end_date"] = dates[-1].isoformat()

        class Request:
            pass

        req = Request()
        req.destination = destination
        req.start_date = dates[0].isoformat()
        req.end_date = dates[-1].isoformat()
        req.budget = current_plan.get("budget") or 20000
        req.budget_currency = current_plan.get("budget_currency", "INR")
        req.party_type = current_plan.get("party_type", "solo")
        req.group_size = current_plan.get("group_size", 1)
        req.notes = current_plan.get("notes")
        result = TravelPlanningService._finalize(
            updated, req, len(dates), research
        )
        return await TravelPlanningService._attach_route_estimates(result)
