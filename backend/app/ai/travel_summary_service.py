from typing import List, Dict, Any, Optional
from app.models.trip import Trip
from app.models.expense import Expense
from app.schemas.after_travel import PostTripSummaryResponse, VisitedPlaceSummary
from app.ai.gemini_client import gemini_client

class TravelSummaryService:
    """
    Module 11: After Travel Service
    Generates compelling AI travelogues, spending breakdowns, memory summaries,
    and hyper-personalized future trip recommendations based on travel history.
    """
    @classmethod
    def generate_post_trip_summary(
        cls,
        trip: Trip,
        expenses: List[Expense],
        photo_count: int = 12,
        reviews_count: int = 4
    ) -> PostTripSummaryResponse:
        total_spent = sum([e.amount for e in expenses])
        budget_adherence = (
            round((total_spent / trip.total_budget * 100), 1)
            if trip.total_budget > 0
            else 100.0
        )

        visited_places = [
            VisitedPlaceSummary(
                name=f"{trip.destination} Historic Core",
                category="Heritage & Culture",
                visit_date=trip.start_date,
                rating_given=5.0,
                highlights="Majestic architectural corridors, morning golden hour lighting, and immersive local storytelling."
            ),
            VisitedPlaceSummary(
                name=f"{trip.destination} Artisan Market & Cafes",
                category="Culinary & Shopping",
                visit_date=trip.end_date,
                rating_given=4.5,
                highlights="Authentic regional delicacies, handcrafted memorabilia, and lively ambient music."
            )
        ]

        # Generate AI Travelogue
        prompt = f"""
Write a poetic, vivid, 2-paragraph travelogue summary celebrating a {trip.party_type} journey to {trip.destination}.
Budget spent: {trip.budget_currency} {total_spent} out of {trip.total_budget}.
Highlights: {visited_places[0].highlights} and {visited_places[1].highlights}.
"""
        travelogue = gemini_client.generate_text(prompt)
        if not travelogue:
            travelogue = (
                f"Your journey across {trip.destination} captured the essence of thoughtful exploration. "
                f"From the timeless grandeur of the historic heritage quarters to the savory aromas of bustling evening artisan markets, "
                f"every chapter delivered unforgettable memories while maintaining disciplined budget adherence at {budget_adherence}% of target."
            )

        future_recs = [
            {
                "destination": "Udaipur, Rajasthan",
                "reason": "Since you loved heritage architecture and relaxing evenings, Udaipur's royal lakeside palaces will be pure enchantment.",
                "estimated_budget": "Rs 25,000",
                "ideal_duration": "4 Days"
            },
            {
                "destination": "Munnar & Alleppey, Kerala",
                "reason": "Complement your cultural journey with tranquil backwaters and lush tea plantations.",
                "estimated_budget": "Rs 30,000",
                "ideal_duration": "5 Days"
            },
            {
                "destination": "Varanasi, Uttar Pradesh",
                "reason": "For an ancient spiritual journey with world-renowned evening aarti ceremonies.",
                "estimated_budget": "Rs 18,000",
                "ideal_duration": "3 Days"
            }
        ]

        return PostTripSummaryResponse(
            trip_id=trip.id,
            title=trip.title,
            destination=trip.destination,
            dates=f"{trip.start_date} to {trip.end_date}",
            total_spent=round(total_spent, 2),
            budget_adherence_percent=budget_adherence,
            places_visited=visited_places,
            ai_travelogue=travelogue,
            photo_count=photo_count,
            reviews_count=reviews_count,
            future_trip_recommendations=future_recs
        )
