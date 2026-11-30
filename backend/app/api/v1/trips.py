import math
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone, timedelta
from app.core.database import get_db
from app.core.deps import get_current_user, verify_trip_ownership
from app.models.user import User
from app.models.trip import Trip, TripDay, Activity
from app.schemas.trip import (
    TripPlanGenerateRequest,
    TripModifyRequest,
    TripCreate,
    TripUpdate,
    TripResponse,
    ActivityCreate,
    ActivityUpdate,
    ActivityResponse
)
from app.ai.travel_planning_service import TravelPlanningService
from app.ai.destination_recommendation_service import DestinationRecommendationService

router = APIRouter(prefix="/trips", tags=["Trips & Itineraries"])

@router.post("/generate", response_model=Dict[str, Any])
async def generate_ai_itinerary(
    req: TripPlanGenerateRequest,
    user: User = Depends(get_current_user)
):
    """
    Module 1: Generates a complete AI-personalized, day-by-day travel plan
    taking budget, duration, party composition, and interests into account.
    """
    try:
        return await TravelPlanningService.generate_itinerary(req)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc)
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc)
        )

@router.post("/modify", response_model=Dict[str, Any])
async def modify_ai_itinerary(
    mod_req: TripModifyRequest,
    user: User = Depends(get_current_user)
):
    """
    Module 1: Modifies an existing itinerary in place using natural language instructions.
    """
    try:
        return await TravelPlanningService.modify_itinerary(
            mod_req.current_plan,
            mod_req.instruction
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc)
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc)
        )

@router.get("/destinations/recommendations")
def get_destination_recommendations(
    budget: Optional[float] = None,
    tag: Optional[str] = None,
    party_type: Optional[str] = None,
    query: Optional[str] = None
):
    """
    Module 1: Destination Recommendations tailored to budget, mood, and party type.
    """
    return DestinationRecommendationService.get_recommendations(budget, tag, party_type, query)

@router.post("/save", response_model=TripResponse)
def save_generated_trip(
    trip_data: Dict[str, Any],
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Save a reviewed itinerary without inventing missing data."""

    dest = trip_data.get("destination")
    title = trip_data.get("title")
    days_data = trip_data.get("days")

    if not isinstance(dest, str) or not dest.strip():
        raise HTTPException(status_code=422, detail="A valid destination is required.")

    if not isinstance(title, str) or not title.strip():
        raise HTTPException(status_code=422, detail="A valid trip title is required.")

    if not isinstance(days_data, list) or not days_data:
        raise HTTPException(status_code=422, detail="A non-empty itinerary is required.")

    if len(days_data) > 30:
        raise HTTPException(status_code=422, detail="A single itinerary cannot exceed 30 days.")

    # Use the user's original budget, never an AI-generated cost estimate.
    raw_budget = trip_data.get("budget", trip_data.get("total_budget"))

    try:
        total_budget = float(raw_budget)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=422,
            detail="A valid user-provided trip budget is required."
        )

    if not math.isfinite(total_budget) or total_budget <= 0:
        raise HTTPException(status_code=422, detail="Trip budget must be positive and finite.")

    currency = trip_data.get("budget_currency", "INR")
    if not isinstance(currency, str) or not currency.strip():
        raise HTTPException(status_code=422, detail="A valid budget currency is required.")

    try:
        group_size = int(trip_data.get("group_size", 1))
    except (TypeError, ValueError):
        raise HTTPException(status_code=422, detail="Invalid group size.")

    if group_size <= 0:
        raise HTTPException(status_code=422, detail="Group size must be positive.")

    normalized_days = []
    parsed_dates = []

    try:
        for index, day in enumerate(days_data):
            if not isinstance(day, dict):
                raise ValueError("Each itinerary day must be an object.")

            day_date = day.get("date")
            parsed_date = datetime.strptime(day_date, "%Y-%m-%d").date()
            parsed_dates.append(parsed_date)

            activities = day.get("activities", [])
            if not isinstance(activities, list):
                raise ValueError("Day activities must be a list.")

            normalized_days.append((day, activities, index))
    except (TypeError, ValueError) as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid itinerary dates or day structure: {exc}"
        )

    if (
        len(set(parsed_dates)) != len(parsed_dates)
        or any(
            parsed_dates[index] != parsed_dates[0] + timedelta(days=index)
            for index in range(len(parsed_dates))
        )
    ):
        raise HTTPException(
            status_code=422,
            detail="Itinerary dates must be unique, chronological and consecutive."
        )

    start_date = parsed_dates[0].isoformat()
    end_date = parsed_dates[-1].isoformat()

    trip = Trip(
        user_id=user.id,
        title=title.strip(),
        destination=dest.strip(),
        start_date=start_date,
        end_date=end_date,
        total_budget=total_budget,
        budget_currency=currency.strip().upper(),
        party_type=trip_data.get("party_type") or "solo",
        group_size=group_size,
        notes=trip_data.get("notes"),
        status="planning",
        cover_image_url=trip_data.get("cover_image_url"),
        ai_generated=trip_data
    )

    try:
        db.add(trip)
        db.flush()

        for day, activities, index in normalized_days:
            day_model = TripDay(
                trip_id=trip.id,
                day_number=index + 1,
                date=day["date"],
                theme=day.get("theme"),
                summary=day.get("summary")
            )
            db.add(day_model)
            db.flush()

            for act in activities:
                if not isinstance(act, dict):
                    raise ValueError("Every activity must be an object.")

                activity_title = act.get("title")
                if not isinstance(activity_title, str) or not activity_title.strip():
                    raise ValueError("Every activity must have a valid title.")

                latitude = act.get("latitude")
                longitude = act.get("longitude")

                if (latitude is None) != (longitude is None):
                    raise ValueError("Activity latitude and longitude must both be provided or omitted.")

                latitude = float(latitude) if latitude is not None else None
                longitude = float(longitude) if longitude is not None else None

                if latitude is not None and (
                    not math.isfinite(latitude) or not (-90 <= latitude <= 90)
                ):
                    raise ValueError("Activity latitude is invalid.")

                if longitude is not None and (
                    not math.isfinite(longitude) or not (-180 <= longitude <= 180)
                ):
                    raise ValueError("Activity longitude is invalid.")

                raw_cost = act.get("estimated_cost")
                cost = float(raw_cost) if raw_cost is not None else None

                if cost is not None and (not math.isfinite(cost) or cost < 0):
                    raise ValueError("Activity cost must be non-negative and finite.")

                raw_duration = act.get("duration_hours", 1.5)
                duration = float(raw_duration)

                if not math.isfinite(duration) or duration <= 0:
                    raise ValueError("Activity duration must be positive and finite.")

                activity_model = Activity(
                    trip_day_id=day_model.id,
                    title=activity_title.strip(),
                    description=act.get("description"),
                    time_slot=act.get("time_slot"),
                    location_name=act.get("location_name"),
                    latitude=latitude,
                    longitude=longitude,
                    estimated_cost=cost,
                    booking_status=act.get("booking_status", "not_booked"),
                    category=act.get("category", "sightseeing"),
                    duration_hours=duration
                )
                db.add(activity_model)

        db.commit()
        db.refresh(trip)

    except (TypeError, ValueError) as exc:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save itinerary. No partial trip was saved."
        )

    return TripResponse.model_validate(trip)

@router.get("", response_model=List[TripResponse])
def get_user_trips(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    trips = db.query(Trip).filter(Trip.user_id == user.id).order_by(Trip.id.desc()).all()
    return [TripResponse.model_validate(t) for t in trips]

@router.get("/{trip_id}", response_model=TripResponse)
def get_trip_details(
    trip_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    trip = verify_trip_ownership(db, trip_id, user)
    return TripResponse.model_validate(trip)

@router.delete("/{trip_id}")
def delete_trip(
    trip_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    trip = verify_trip_ownership(db, trip_id, user)
    try:
        db.delete(trip)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete trip."
        )
    return {"message": "Trip deleted successfully"}

@router.patch("/activity/{activity_id}", response_model=ActivityResponse)
def update_activity(
    activity_id: int,
    act_in: ActivityUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    activity = (
        db.query(Activity)
        .join(TripDay, Activity.trip_day_id == TripDay.id)
        .join(Trip, TripDay.trip_id == Trip.id)
        .filter(Activity.id == activity_id, Trip.user_id == user.id)
        .first()
    )
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found or unauthorized")

    updates = act_in.model_dump(exclude_unset=True)

    if "title" in updates:
        title = updates["title"]
        if not isinstance(title, str) or not title.strip():
            raise HTTPException(status_code=422, detail="Activity title cannot be empty.")
        updates["title"] = title.strip()

    latitude = updates.get("latitude", activity.latitude)
    longitude = updates.get("longitude", activity.longitude)

    if (latitude is None) != (longitude is None):
        raise HTTPException(
            status_code=422,
            detail="Latitude and longitude must both be provided or omitted."
        )

    try:
        latitude = float(latitude) if latitude is not None else None
        longitude = float(longitude) if longitude is not None else None
    except (TypeError, ValueError):
        raise HTTPException(status_code=422, detail="Invalid activity coordinates.")

    if latitude is not None and (
        not math.isfinite(latitude) or not -90 <= latitude <= 90
    ):
        raise HTTPException(status_code=422, detail="Activity latitude is invalid.")

    if longitude is not None and (
        not math.isfinite(longitude) or not -180 <= longitude <= 180
    ):
        raise HTTPException(status_code=422, detail="Activity longitude is invalid.")

    if "latitude" in updates:
        updates["latitude"] = latitude
    if "longitude" in updates:
        updates["longitude"] = longitude

    if "estimated_cost" in updates:
        cost = updates["estimated_cost"]
        if cost is not None and (
            not math.isfinite(cost) or cost < 0
        ):
            raise HTTPException(
                status_code=422,
                detail="Activity cost must be non-negative and finite."
            )

    if "duration_hours" in updates:
        duration = updates["duration_hours"]
        if duration is not None and (
            not math.isfinite(duration) or duration <= 0
        ):
            raise HTTPException(
                status_code=422,
                detail="Activity duration must be positive and finite."
            )

    for field, value in updates.items():
        setattr(activity, field, value)

    try:
        db.commit()
        db.refresh(activity)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update activity."
        )

    return ActivityResponse.model_validate(activity)
