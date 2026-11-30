from typing import List

from app.models.trip import Trip
from app.models.expense import Expense
from app.schemas.after_travel import (
    PostTripSummaryResponse,
    VisitedPlaceSummary,
)


class TravelSummaryService:
    """
    Builds an after-travel summary from recorded user data only.
    No visited places, ratings, stories or recommendations are invented.
    """

    @classmethod
    def generate_post_trip_summary(
        cls,
        trip: Trip,
        expenses: List[Expense],
        photo_count: int = 0,
        reviews_count: int = 0
    ) -> PostTripSummaryResponse:
        trip_currency = (trip.budget_currency or "INR").upper()

        comparable_expenses = [
            expense
            for expense in expenses
            if (expense.currency or "INR").upper() == trip_currency
        ]

        excluded_currency_count = len(expenses) - len(comparable_expenses)
        total_spent = round(
            sum(float(expense.amount) for expense in comparable_expenses),
            2
        )

        budget = float(trip.total_budget or 0)

        budget_adherence = (
            round((total_spent / budget) * 100, 1)
            if budget > 0 and comparable_expenses and excluded_currency_count == 0
            else None
        )

        if not expenses:
            travelogue = (
                "No trip expenses have been recorded yet. "
                "Your travel summary will reflect information as you add it."
            )
        elif not comparable_expenses:
            travelogue = (
                f"Expenses are recorded for this trip, but none use "
                f"the trip currency ({trip_currency}). "
                "A reliable spending comparison is not available."
            )
        else:
            travelogue = (
                f"For your trip to {trip.destination}, "
                f"{trip_currency} {total_spent:.2f} in matching-currency "
                "expenses has been recorded. "
                + (
                    f"{excluded_currency_count} expense(s) in other currencies "
                    "are excluded from this total. Budget usage percentage "
                    "is unavailable because currencies are mixed. "
                    if excluded_currency_count else ""
                )
                + "This summary reflects recorded expenses, not independently "
                "verified payments or places visited."
            )

        return PostTripSummaryResponse(
            trip_id=trip.id,
            title=trip.title,
            destination=trip.destination,
            dates=f"{trip.start_date} to {trip.end_date}",
            budget_currency=trip_currency,
            total_spent=total_spent,
            excluded_currency_expense_count=excluded_currency_count,
            budget_adherence_percent=budget_adherence,
            places_visited=[],
            ai_travelogue=travelogue,
            photo_count=photo_count,
            reviews_count=reviews_count,
            future_trip_recommendations=[]
        )
