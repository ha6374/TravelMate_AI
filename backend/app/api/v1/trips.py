from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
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
def generate_ai_itinerary(
    req: TripPlanGenerateRequest,
    user: User = Depends(get_current_user)
):
    """
    Module 1: Generates a complete AI-personalized, day-by-day travel plan
    taking budget, duration, party composition, and interests into account.
    """
    plan = TravelPlanningService.generate_itinerary(req)
    return plan

@router.post("/modify", response_model=Dict[str, Any])
def modify_ai_itinerary(
    mod_req: TripModifyRequest,
    user: User = Depends(get_current_user)
):
    """
    Module 1: Modifies an existing itinerary in place using natural language instructions.
    """
    modified = TravelPlanningService.modify_itinerary(mod_req.current_plan, mod_req.instruction)
    return modified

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
    """
    Saves a generated itinerary permanently into the database with day-by-day activities.
    """
    dest = trip_data.get("destination", "Incredible India")
    title = trip_data.get("title", f"Trip to {dest}")
    days_data = trip_data.get("days", [])
    
    start_date = days_data[0].get("date", datetime.now().strftime("%Y-%m-%d")) if days_data else datetime.now().strftime("%Y-%m-%d")
    end_date = days_data[-1].get("date", datetime.now().strftime("%Y-%m-%d")) if days_data else start_date

    raw_budget = trip_data.get("estimated_total_cost", trip_data.get("total_budget", 20000.0))
    try:
        total_budget = float(raw_budget)
    except (TypeError, ValueError):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid trip budget value.")
    if total_budget <= 0:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Trip budget must be greater than zero.")

    raw_group_size = trip_data.get("group_size", 1)
    try:
        group_size = int(raw_group_size)
    except (TypeError, ValueError):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid group size.")
    if group_size <= 0:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Group size must be positive.")

    trip = Trip(
        user_id=user.id,
        title=title,
        destination=dest,
        start_date=start_date,
        end_date=end_date,
        total_budget=total_budget,
        budget_currency="INR",
        party_type=trip_data.get("party_type", "solo"),
        group_size=group_size,
        status="planning",
        cover_image_url="https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80",
        ai_generated=trip_data
    )
    db.add(trip)
    db.commit()
    db.refresh(trip)

    # Insert days & activities
    for d_idx, d in enumerate(days_data):
        day_model = TripDay(
            trip_id=trip.id,
            day_number=d.get("day_number", d_idx + 1),
            date=d.get("date", start_date),
            theme=d.get("theme", f"Day {d_idx + 1}"),
            summary=d.get("summary", "")
        )
        db.add(day_model)
        db.commit()
        db.refresh(day_model)

        for act in d.get("activities", []):
            activity_model = Activity(
                trip_day_id=day_model.id,
                title=act.get("title", "Sightseeing"),
                description=act.get("description", ""),
                time_slot=act.get("time_slot", "Morning"),
                location_name=act.get("location_name", dest),
                latitude=act.get("latitude", 28.6139),
                longitude=act.get("longitude", 77.2090),
                estimated_cost=float(act.get("estimated_cost", 0.0)),
                booking_status=act.get("booking_status", "not_booked"),
                category=act.get("category", "sightseeing"),
                duration_hours=float(act.get("duration_hours", 2.0))
            )
            db.add(activity_model)

    db.commit()
    db.refresh(trip)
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
    db.delete(trip)
    db.commit()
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

    for field, val in act_in.model_dump(exclude_unset=True).items():
        setattr(activity, field, val)

    db.commit()
    db.refresh(activity)
    return ActivityResponse.model_validate(activity)
