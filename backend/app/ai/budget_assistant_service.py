from typing import List, Dict, Optional
from collections import defaultdict

from app.models.expense import Expense
from app.schemas.budget import BudgetSummaryResponse, BudgetCategoryBreakdown


class BudgetAssistantService:
    """Calculate expense totals and budget status without inventing projections."""

    CATEGORY_DEFAULTS = {
        "accommodation": 0.30,
        "food": 0.25,
        "transportation": 0.20,
        "activity": 0.12,
        "shopping": 0.05,
        "emergency": 0.05,
        "other": 0.03,
    }

    @classmethod
    def calculate_budget_summary(
        cls,
        total_budget: float,
        expenses: List[Expense],
        trip_id: Optional[int] = None,
        currency: str = "INR",
    ) -> BudgetSummaryResponse:

        currency = (currency or "INR").upper()
        currency_totals: Dict[str, float] = defaultdict(float)

        for expense in expenses:
            expense_currency = (expense.currency or "INR").upper()
            currency_totals[expense_currency] += float(expense.amount or 0)

        if any(code != currency for code in currency_totals):
            raise ValueError(
                "Expenses contain different currencies. "
                "Convert them to the trip currency before calculating the budget."
            )

        total_spent = round(sum(currency_totals.values()), 2)
        total_budget = max(0.0, float(total_budget or 0))
        remaining = round(max(0.0, total_budget - total_spent), 2)

        category_spending: Dict[str, float] = {
            category: 0.0 for category in cls.CATEGORY_DEFAULTS
        }

        for expense in expenses:
            category = (expense.category or "other").strip().lower()
            if category not in category_spending:
                category = "other"
            category_spending[category] += float(expense.amount or 0)

        categories = []

        for category, ratio in cls.CATEGORY_DEFAULTS.items():
            allocated = total_budget * ratio
            spent = category_spending[category]

            categories.append(
                BudgetCategoryBreakdown(
                    category=category.capitalize(),
                    allocated=round(allocated, 2),
                    spent=round(spent, 2),
                    percentage_used=round(
                        spent / allocated * 100 if allocated > 0 else 0.0,
                        1,
                    ),
                )
            )

        percentage_used = (
            total_spent / total_budget * 100 if total_budget > 0 else 0.0
        )
        is_over_budget = total_spent > total_budget

        if is_over_budget:
            status_alert = (
                f"Budget exceeded by {currency} "
                f"{round(total_spent - total_budget, 2)}."
            )
        else:
            status_alert = (
                f"{round(percentage_used, 1)}% of budget used. "
                f"{currency} {remaining:.2f} remaining."
            )

        expense_days = {
            expense.date for expense in expenses if expense.date
        }
        daily_average = (
            total_spent / len(expense_days) if expense_days else 0.0
        )

        suggestions = []

        if is_over_budget:
            suggestions.append(
                "Your recorded expenses exceed the budget. Review recent "
                "expenses and adjust remaining spending."
            )

        if category_spending["food"] > total_budget * 0.30:
            suggestions.append(
                "Food spending is relatively high compared with the total budget."
            )

        if category_spending["transportation"] > total_budget * 0.25:
            suggestions.append(
                "Review transportation expenses and consider combining nearby trips."
            )

        if not suggestions:
            suggestions.append(
                "Continue recording expenses to keep your budget information accurate."
            )

        return BudgetSummaryResponse(
            trip_id=trip_id,
            total_budget=round(total_budget, 2),
            total_spent=total_spent,
            remaining_budget=remaining,
            currency=currency,
            daily_average_spent=round(daily_average, 2),
            projected_total=None,
            is_over_budget=is_over_budget,
            status_alert=status_alert,
            categories=categories,
            money_saving_suggestions=suggestions,
        )
