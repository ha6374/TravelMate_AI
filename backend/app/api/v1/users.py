from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import normalize_and_validate_indian_phone
from app.models.user import User, UserPreference
from app.models.trip import Trip
from app.models.destination import SavedPlace
from app.models.expense import Expense
from app.schemas.user import UserResponse, UserUpdate, UserPreferenceResponse, UserPreferenceUpdate

router = APIRouter(prefix="/users", tags=["User Accounts & Dashboard"])

@router.put("/profile", response_model=UserResponse)
def update_profile(
    user_in: UserUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if user_in.full_name is not None:
        user.full_name = user_in.full_name.strip()
    if user_in.phone is not None:
        try:
            normalized_phone = normalize_and_validate_indian_phone(user_in.phone)
        except ValueError as ve:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))

        if normalized_phone != user.phone:
            existing_phone = (
                db.query(User)
                .filter(User.phone == normalized_phone, User.id != user.id)
                .first()
            )
            if existing_phone:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="An account with this mobile number is already registered."
                )
            user.phone = normalized_phone
            user.is_phone_verified = False
    if user_in.avatar_url is not None:
        user.avatar_url = user_in.avatar_url

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update profile."
        )
    return UserResponse.model_validate(user)

@router.get("/preferences", response_model=UserPreferenceResponse)
def get_preferences(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    pref = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    if not pref:
        pref = UserPreference(user_id=user.id)
        db.add(pref)
        try:
            db.commit()
            db.refresh(pref)
        except Exception:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Unable to load preferences."
            )
    return UserPreferenceResponse.model_validate(pref)

@router.put("/preferences", response_model=UserPreferenceResponse)
def update_preferences(
    pref_in: UserPreferenceUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    pref = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    if not pref:
        pref = UserPreference(user_id=user.id)
        db.add(pref)

    for field, val in pref_in.model_dump(exclude_unset=True).items():
        setattr(pref, field, val)

    try:
        db.commit()
        db.refresh(pref)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update preferences."
        )
    return UserPreferenceResponse.model_validate(pref)

@router.get("/dashboard")
def get_personal_dashboard(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    trips = db.query(Trip).filter(Trip.user_id == user.id).order_by(Trip.id.desc()).all()
    saved_places = db.query(SavedPlace).filter(SavedPlace.user_id == user.id).all()
    expenses = db.query(Expense).filter(Expense.user_id == user.id).all()

    inr_expenses = [e for e in expenses if (e.currency or "INR").upper() == "INR"]
    total_spent = round(sum(float(e.amount) for e in inr_expenses), 2)
    excluded_currency_count = len(expenses) - len(inr_expenses)
    upcoming_trips = [t for t in trips if t.status in ("planning", "active")]
    completed_trips = [t for t in trips if t.status == "completed"]

    return {
        "user_name": user.full_name,
        "avatar_url": user.avatar_url,
        "stats": {
            "total_trips": len(trips),
            "upcoming_trips_count": len(upcoming_trips),
            "completed_trips_count": len(completed_trips),
            "saved_places_count": len(saved_places),
            "total_spent_inr": total_spent,
            "excluded_currency_expense_count": excluded_currency_count,
            "currency": "INR"
        },
        "recent_trips": [
            {
                "id": t.id,
                "title": t.title,
                "destination": t.destination,
                "start_date": t.start_date,
                "end_date": t.end_date,
                "status": t.status,
                "total_budget": t.total_budget
            }
            for t in trips[:4]
        ],
        "travel_preferences": {
            "travel_style": user.preference.travel_style if user.preference else "balanced",
            "diet": user.preference.diet_preference if user.preference else "vegetarian",
            "language": user.preference.language if user.preference else "en",
            "theme": user.preference.theme if user.preference else "light"
        }
    }
