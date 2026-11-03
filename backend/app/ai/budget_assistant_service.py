from typing import List, Dict, Any, Optional
from app.models.expense import Expense
from app.schemas.budget import BudgetSummaryResponse, BudgetCategoryBreakdown

class BudgetAssistantService:
    """
    Module 7: Budget & Expense Intelligence Service
    Calculates spending velocity, category breakdowns, over-budget alerts,
    and returns tailored cost-saving recommendations.
    """
    CATEGORY_DEFAULTS = {
        "accommodation": 0.35,
        "food": 0.25,
        "transportation": 0.20,
        "activity": 0.12,
        "shopping": 0.05,
        "other": 0.03
    }

    @classmethod
    def calculate_budget_summary(
        cls,
        total_budget: float,
        expenses: List[Expense],
        trip_id: Optional[int] = None,
        currency: str = "INR"
    ) -> BudgetSummaryResponse:
        total_spent = sum([e.amount for e in expenses])
        remaining = max(0.0, total_budget - total_spent)

        # Categorize
        cat_spending: Dict[str, float] = {k: 0.0 for k in cls.CATEGORY_DEFAULTS.keys()}
        for exp in expenses:
            cat = exp.category.lower() if exp.category else "other"
            if cat not in cat_spending:
                cat_spending[cat] = 0.0
            cat_spending[cat] += exp.amount

        categories_breakdown: List[BudgetCategoryBreakdown] = []
        for cat, spent in cat_spending.items():
            ratio = cls.CATEGORY_DEFAULTS.get(cat, 0.05)
            allocated = total_budget * ratio
            pct = round((spent / allocated * 100) if allocated > 0 else 0.0, 1)
            categories_breakdown.append(BudgetCategoryBreakdown(
                category=cat.capitalize(),
                allocated=round(allocated, 2),
                spent=round(spent, 2),
                percentage_used=pct
            ))

        # Alert status
        pct_used = (total_spent / total_budget * 100) if total_budget > 0 else 0
        is_over = total_spent > total_budget
        if is_over:
            status_alert = f"CRITICAL: Budget exceeded by {currency} {round(total_spent - total_budget, 2)}! Implement cost-saving measures immediately."
        elif pct_used >= 80:
            status_alert = f"WARNING: {round(pct_used, 1)}% of total budget consumed. {currency} {round(remaining, 2)} remaining."
        elif pct_used >= 50:
            status_alert = f"MODERATE: Spending is on track. {round(100 - pct_used, 1)}% budget still available."
        else:
            status_alert = f"HEALTHY: Budget in prime condition. Only {round(pct_used, 1)}% used so far."

        # Money saving tips
        tips = [
            "Use UPI or QR payments instead of currency conversion counters or ATM credit cards to eliminate surcharge fees.",
            "Purchase a multi-day City Metro Smart Card to save 30% over individual transit tokens.",
            "Opt for iconic local dining thalis or reputable heritage dhabas which offer authentic gourmet food at a third of 5-star hotel restaurant costs.",
            "Book government ASI monument passes online directly via ASI portals for a flat Rs 25-50 discount per ticket."
        ]

        if cat_spending.get("food", 0) > (total_budget * 0.35):
            tips.insert(0, "Notice: Food expenditure is tracking higher than average. Try dining at reputable mid-tier cafes or vegetarian family bistros.")
        if cat_spending.get("transportation", 0) > (total_budget * 0.28):
            tips.insert(0, "Notice: Transport spending is high. Combine nearby attractions or take metro/e-rickshaws for short 1-2 km hops.")

        return BudgetSummaryResponse(
            trip_id=trip_id,
            total_budget=round(total_budget, 2),
            total_spent=round(total_spent, 2),
            remaining_budget=round(remaining, 2),
            currency=currency,
            daily_average_spent=round(total_spent / max(1, len(set([e.date for e in expenses]))), 2),
            projected_total=round(total_spent * 1.15, 2),
            is_over_budget=is_over,
            status_alert=status_alert,
            categories=categories_breakdown,
            money_saving_suggestions=tips
        )
