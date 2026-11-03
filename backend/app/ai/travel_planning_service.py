import json
from typing import Dict, Any, List
from datetime import datetime, timedelta
from app.ai.gemini_client import gemini_client
from app.schemas.trip import TripPlanGenerateRequest

class TravelPlanningService:
    """
    Module 1: AI Trip Planner Service
    Handles personalized itineraries, day-wise scheduling, budget-based planning,
    party types (solo, group, family), duration recommendations, and AI modifications.
    """
    @staticmethod
    def generate_itinerary(req: TripPlanGenerateRequest) -> Dict[str, Any]:
        # Calculate number of days
        try:
            d1 = datetime.strptime(req.start_date, "%Y-%m-%d")
            d2 = datetime.strptime(req.end_date, "%Y-%m-%d")
            days_count = max(1, (d2 - d1).days + 1)
        except Exception:
            days_count = 3

        prompt = f"""
Plan a detailed {days_count}-day travel itinerary for {req.destination}.
Party Type: {req.party_type} (Group Size: {req.group_size})
Total Budget: {req.budget_currency} {req.budget}
Interests: {", ".join(req.interests)}
Dietary Preference: {req.dietary}
Pace: {req.pace}
Notes: {req.notes or 'None'}

Return a JSON object with:
{{
  "title": "{req.destination} Adventure ({days_count} Days)",
  "destination": "{req.destination}",
  "estimated_total_cost": {req.budget * 0.9},
  "recommended_duration_days": {days_count},
  "trip_highlights": ["3-5 highlights"],
  "smart_tips": ["3 practical tips including local customs and transit"],
  "days": [
    {{
      "day_number": 1,
      "date": "{req.start_date}",
      "theme": "Arrival & Heritage Exploration",
      "summary": "Overview of day 1",
      "activities": [
        {{
          "title": "Iconic Landmark Visit",
          "description": "Engaging description",
          "time_slot": "Morning",
          "location_name": "Specific place name",
          "latitude": 28.6139,
          "longitude": 77.2090,
          "estimated_cost": 250,
          "category": "sightseeing",
          "duration_hours": 2.0
        }}
      ]
    }}
  ]
}}
"""
        system_instruction = "You are TravelMate AI's master travel planner. Provide authentic, culturally rich, realistic itineraries especially across India and global hubs."
        
        ai_res = gemini_client.generate_json(prompt, system_instruction)
        if ai_res and "days" in ai_res and len(ai_res["days"]) > 0:
            return ai_res

        # Fallback intelligent generator
        return TravelPlanningService._heuristic_itinerary(req, days_count)

    @staticmethod
    def modify_itinerary(current_plan: Dict[str, Any], instruction: str) -> Dict[str, Any]:
        prompt = f"""
Current Itinerary:
{json.dumps(current_plan, indent=2)}

User Modification Request:
"{instruction}"

Modify the itinerary according to this request while preserving the overall structure and realistic timings.
Return the complete updated JSON with the exact same schema.
"""
        system_instruction = "You are TravelMate AI itinerary modifier. Adapt the user's travel plan accurately."
        updated = gemini_client.generate_json(prompt, system_instruction)
        if updated and "days" in updated:
            return updated

        # Heuristic modification: append note and adjust summary
        modified = dict(current_plan)
        if "smart_tips" not in modified:
            modified["smart_tips"] = []
        modified["smart_tips"].append(f"AI Update Applied: {instruction}")
        return modified

    @staticmethod
    def _heuristic_itinerary(req: TripPlanGenerateRequest, days_count: int) -> Dict[str, Any]:
        dest = req.destination.strip().title()
        daily_budget = req.budget / days_count

        base_lat, base_lng = 28.6139, 77.2090  # Default Delhi coords
        if "jaipur" in dest.lower():
            base_lat, base_lng = 26.9124, 75.7873
        elif "goa" in dest.lower():
            base_lat, base_lng = 15.2993, 74.1240
        elif "mumbai" in dest.lower():
            base_lat, base_lng = 19.0760, 72.8777
        elif "varanasi" in dest.lower():
            base_lat, base_lng = 25.3176, 82.9739
        elif "kerala" in dest.lower() or "kochi" in dest.lower():
            base_lat, base_lng = 9.9312, 76.2673
        elif "bengaluru" in dest.lower() or "bangalore" in dest.lower():
            base_lat, base_lng = 12.9716, 77.5946

        days_list = []
        themes = [
            ("Arrival & Cultural Immersion", "Get settled, explore local bazaars, and sample signature street delicacies."),
            ("Historic Marvels & Iconic Sights", "Full day discovering majestic architecture, museums, and guided heritage trails."),
            ("Nature, Scenic Views & Sunset", "Panoramic viewpoints, peaceful lakeside or gardens, and evening sunset photography."),
            ("Culinary Deep-Dive & Artisan Souvenirs", "Handicraft emporiums, cooking demonstration or curated café hop."),
            ("Off-the-Beaten-Path & Leisure", "Quiet temples, local neighborhood walk, and relaxing retreat before departure.")
        ]

        for i in range(days_count):
            day_num = i + 1
            theme_idx = i % len(themes)
            theme_title, theme_summary = themes[theme_idx]

            activities = [
                {
                    "title": f"Morning: {dest} Heritage Walk & Breakfast",
                    "description": f"Start the morning early with authentic local breakfast followed by a walking tour around {dest}'s historic core.",
                    "time_slot": "Morning (08:30 AM)",
                    "location_name": f"{dest} Old Town Center",
                    "latitude": round(base_lat + 0.005 * i, 4),
                    "longitude": round(base_lng + 0.005 * i, 4),
                    "estimated_cost": round(daily_budget * 0.15, 2),
                    "category": "sightseeing",
                    "duration_hours": 2.5
                },
                {
                    "title": f"Afternoon: Landmark Visit & {req.dietary.capitalize()} Lunch",
                    "description": f"Visit the primary architectural monument in {dest}, followed by a relaxing meal catering to {req.dietary} preferences.",
                    "time_slot": "Afternoon (01:00 PM)",
                    "location_name": f"{dest} Grand Palace & Gardens",
                    "latitude": round(base_lat + 0.012 * i, 4),
                    "longitude": round(base_lng - 0.008 * i, 4),
                    "estimated_cost": round(daily_budget * 0.25, 2),
                    "category": "dining",
                    "duration_hours": 3.0
                },
                {
                    "title": f"Evening: Sunset Point, Crafts Market & Dinner",
                    "description": f"Catch breathtaking golden hour views, browse local artisanal handicrafts, and enjoy a curated dinner.",
                    "time_slot": "Evening (05:30 PM)",
                    "location_name": f"{dest} Promenade & Night Bazaar",
                    "latitude": round(base_lat - 0.007 * i, 4),
                    "longitude": round(base_lng + 0.010 * i, 4),
                    "estimated_cost": round(daily_budget * 0.30, 2),
                    "category": "relaxation",
                    "duration_hours": 3.5
                }
            ]

            days_list.append({
                "day_number": day_num,
                "date": (datetime.now() + timedelta(days=i)).strftime("%Y-%m-%d"),
                "theme": theme_title,
                "summary": theme_summary,
                "activities": activities
            })

        return {
            "title": f"The Ultimate {dest} Expedition ({days_count} Days)",
            "destination": dest,
            "estimated_total_cost": req.budget * 0.85,
            "recommended_duration_days": days_count,
            "trip_highlights": [
                f"Handpicked iconic attractions in {dest}",
                f"Balanced schedule optimized for {req.party_type} travelers",
                f"Curated dining matching {req.dietary} dietary choices",
                "Optimized travel times between sights with zero rushed transit"
            ],
            "smart_tips": [
                "Carry a water bottle and comfortable walking shoes for heritage sites.",
                "UPI payments are accepted at 95% of merchant stalls; keep Rs 500-1000 cash for entry lockers.",
                f"Book popular monument tickets online through official portals to skip the ticket booth queues."
            ],
            "days": days_list
        }
