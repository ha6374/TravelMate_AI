from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from datetime import datetime


class ExpenseCreate(BaseModel):
    trip_id: Optional[int] = None
    category: str = Field(..., min_length=1)  # accommodation, food, transportation, activity, shopping, emergency, other
    amount: float = Field(..., gt=0)
    currency: str = "INR"
    description: str = Field(..., min_length=1)
    date: str  # YYYY-MM-DD
    payment_method: str = "upi"
    notes: Optional[str] = None
    receipt_url: Optional[str] = None


class ExpenseUpdate(BaseModel):
    category: Optional[str] = Field(default=None, min_length=1)
    amount: Optional[float] = Field(default=None, gt=0)
    currency: Optional[str] = None
    description: Optional[str] = Field(default=None, min_length=1)
    date: Optional[str] = None
    payment_method: Optional[str] = None
    notes: Optional[str] = None
    receipt_url: Optional[str] = None


class ExpenseResponse(BaseModel):
    id: int
    trip_id: Optional[int] = None
    user_id: int
    category: str
    amount: float
    currency: str
    description: str
    date: str
    payment_method: str
    notes: Optional[str] = None
    receipt_url: Optional[str] = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class BudgetCategoryBreakdown(BaseModel):
    category: str
    allocated: float
    spent: float
    percentage_used: float


class BudgetSummaryResponse(BaseModel):
    trip_id: Optional[int] = None
    total_budget: float
    total_spent: float
    remaining_budget: float
    currency: str = "INR"
    daily_average_spent: float
    projected_total: float
    is_over_budget: bool
    status_alert: str
    categories: List[BudgetCategoryBreakdown]
    money_saving_suggestions: List[str]
