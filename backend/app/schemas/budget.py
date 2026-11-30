from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import Optional, List
from datetime import datetime
import re


VALID_CATEGORIES = {
    "accommodation", "food", "transportation",
    "activity", "shopping", "emergency", "other"
}

VALID_PAYMENT_METHODS = {"upi", "cash", "card"}


def validate_expense_date(value):
    if value is None:
        return value
    if not isinstance(value, str):
        raise ValueError("Date must use YYYY-MM-DD format.")
    try:
        datetime.strptime(value, "%Y-%m-%d")
    except ValueError:
        raise ValueError("Date must be a valid YYYY-MM-DD date.")
    return value


def validate_currency_code(value):
    if value is None:
        return value
    if not isinstance(value, str) or not re.fullmatch(r"[A-Z]{3}", value):
        raise ValueError("Currency must be a 3-letter uppercase code.")
    return value


class ExpenseCreate(BaseModel):
    trip_id: Optional[int] = None
    category: str = Field(..., min_length=1)
    amount: float = Field(..., gt=0, allow_inf_nan=False)
    currency: str = "INR"
    description: str = Field(..., min_length=1)
    date: str
    payment_method: str = "upi"
    notes: Optional[str] = None
    receipt_url: Optional[str] = None

    @field_validator("category")
    @classmethod
    def validate_category(cls, value):
        value = value.strip().lower()
        if value not in VALID_CATEGORIES:
            raise ValueError("Invalid expense category.")
        return value

    @field_validator("description")
    @classmethod
    def validate_description(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("Description cannot be empty.")
        return value

    @field_validator("date")
    @classmethod
    def validate_date(cls, value):
        return validate_expense_date(value)

    @field_validator("currency")
    @classmethod
    def validate_currency(cls, value):
        return validate_currency_code(value)

    @field_validator("payment_method")
    @classmethod
    def validate_payment_method(cls, value):
        value = value.strip().lower()
        if value not in VALID_PAYMENT_METHODS:
            raise ValueError("Invalid payment method.")
        return value


class ExpenseUpdate(BaseModel):
    category: Optional[str] = Field(default=None, min_length=1)
    amount: Optional[float] = Field(default=None, gt=0, allow_inf_nan=False)
    description: Optional[str] = Field(default=None, min_length=1)
    date: Optional[str] = None
    payment_method: Optional[str] = None
    notes: Optional[str] = None
    receipt_url: Optional[str] = None

    @field_validator("category")
    @classmethod
    def validate_category(cls, value):
        if value is None:
            return value
        value = value.strip().lower()
        if value not in VALID_CATEGORIES:
            raise ValueError("Invalid expense category.")
        return value

    @field_validator("description")
    @classmethod
    def validate_description(cls, value):
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Description cannot be empty.")
        return value

    @field_validator("date")
    @classmethod
    def validate_date(cls, value):
        return validate_expense_date(value)

    @field_validator("payment_method")
    @classmethod
    def validate_payment_method(cls, value):
        if value is None:
            return value
        value = value.strip().lower()
        if value not in VALID_PAYMENT_METHODS:
            raise ValueError("Invalid payment method.")
        return value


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
    projected_total: Optional[float] = None
    is_over_budget: bool
    status_alert: str
    categories: List[BudgetCategoryBreakdown]
    money_saving_suggestions: List[str]
