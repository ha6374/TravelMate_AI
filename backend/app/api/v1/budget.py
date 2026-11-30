from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone
from app.core.database import get_db
from app.core.deps import get_current_user, verify_trip_ownership
from app.models.user import User
from app.models.trip import Trip
from app.models.expense import Expense
from app.schemas.budget import (
    ExpenseCreate,
    ExpenseUpdate,
    ExpenseResponse,
    BudgetSummaryResponse
)
from app.ai.budget_assistant_service import BudgetAssistantService

router = APIRouter(prefix="/budget", tags=["Budget & Expense Intelligence"])

@router.get("/summary", response_model=BudgetSummaryResponse)
def get_budget_summary(
    trip_id: Optional[int] = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Module 7: Returns complete budget velocity, category breakdown,
    remaining budget, budget status alerts, and AI cost-saving tips.
    """
    query = db.query(Expense).filter(Expense.user_id == user.id)
    total_budget = 35000.0
    currency = "INR"

    if trip_id is not None:
        trip = verify_trip_ownership(db, trip_id, user)
        query = query.filter(Expense.trip_id == trip.id)
        total_budget = trip.total_budget
        currency = trip.budget_currency
    else:
        query = query.filter(Expense.trip_id.is_(None))

    expenses = query.order_by(Expense.date.desc()).all()

    try:
        return BudgetAssistantService.calculate_budget_summary(
            total_budget, expenses, trip_id, currency
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc)
        )

@router.get("/expenses", response_model=List[ExpenseResponse])
def get_expenses(
    trip_id: Optional[int] = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Expense).filter(Expense.user_id == user.id)
    if trip_id is not None:
        trip = verify_trip_ownership(db, trip_id, user)
        query = query.filter(Expense.trip_id == trip.id)
    else:
        query = query.filter(Expense.trip_id.is_(None))
    expenses = query.order_by(Expense.date.desc(), Expense.id.desc()).all()
    return [ExpenseResponse.model_validate(e) for e in expenses]

@router.post("/expenses", response_model=ExpenseResponse)
def create_expense(
    exp_in: ExpenseCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if exp_in.trip_id is not None:
        verify_trip_ownership(db, exp_in.trip_id, user)

    expense = Expense(
        trip_id=exp_in.trip_id,
        user_id=user.id,
        category=exp_in.category,
        amount=exp_in.amount,
        currency=exp_in.currency or "INR",
        description=exp_in.description,
        date=exp_in.date or datetime.now().strftime("%Y-%m-%d"),
        payment_method=exp_in.payment_method or "upi",
        notes=exp_in.notes,
        receipt_url=exp_in.receipt_url
    )
    try:
        db.add(expense)
        db.commit()
        db.refresh(expense)
        return ExpenseResponse.model_validate(expense)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not save expense. Please try again."
        )

@router.put("/expenses/{expense_id}", response_model=ExpenseResponse)
def update_expense(
    expense_id: int,
    exp_in: ExpenseUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Module 7: Edit an existing expense record.
    Ensures user ownership before updating fields.
    """
    expense = db.query(Expense).filter(Expense.id == expense_id, Expense.user_id == user.id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found or unauthorized")

    for field, val in exp_in.model_dump(exclude_unset=True).items():
        if val is not None:
            setattr(expense, field, val)

    try:
        db.commit()
        db.refresh(expense)
        return ExpenseResponse.model_validate(expense)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not update expense. Please try again."
        )

@router.delete("/expenses/{expense_id}")
def delete_expense(
    expense_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    expense = db.query(Expense).filter(Expense.id == expense_id, Expense.user_id == user.id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found or unauthorized")
    try:
        db.delete(expense)
        db.commit()
        return {"message": "Expense record removed"}
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not delete expense. Please try again."
        )
