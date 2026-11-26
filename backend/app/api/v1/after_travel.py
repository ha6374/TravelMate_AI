from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
from app.core.database import get_db
from app.core.deps import get_current_user, verify_trip_ownership
from app.models.user import User
from app.models.trip import Trip
from app.models.expense import Expense
from app.models.history import TravelHistory, PhotoJournal, Review
from app.schemas.after_travel import (
    PhotoJournalCreate,
    PhotoJournalResponse,
    ReviewCreate,
    ReviewResponse,
    PostTripSummaryResponse
)
from app.ai.travel_summary_service import TravelSummaryService

router = APIRouter(prefix="/after-travel", tags=["After Travel & Memories"])

@router.get("/summary/{trip_id}", response_model=PostTripSummaryResponse)
def get_post_trip_summary(
    trip_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Module 11: Generates complete after-travel dossier with AI travelogue,
    budget adherence report, visited places archive, and future trip recommendations.
    """
    trip = verify_trip_ownership(db, trip_id, user)

    expenses = db.query(Expense).filter(Expense.trip_id == trip.id, Expense.user_id == user.id).all()
    photos_count = db.query(PhotoJournal).filter(PhotoJournal.user_id == user.id).count()
    reviews_count = db.query(Review).filter(Review.user_id == user.id).count()

    return TravelSummaryService.generate_post_trip_summary(trip, expenses, photos_count, reviews_count)

@router.get("/photos", response_model=List[PhotoJournalResponse])
def get_photo_journal(
    trip_id: Optional[int] = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(PhotoJournal).filter(PhotoJournal.user_id == user.id)
    if trip_id is not None:
        trip = verify_trip_ownership(db, trip_id, user)
        query = query.filter(PhotoJournal.trip_id == trip.id)
    photos = query.order_by(PhotoJournal.id.desc()).all()

    if not photos and trip_id is None:
        # Provide sample default travel photos for an inspiring starting state
        samples = [
            PhotoJournal(
                user_id=user.id,
                trip_id=None,
                caption="Sunrise over Amber Fort ramparts",
                image_url="https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80",
                location_name="Amber Fort, Jaipur",
                date_taken="2026-10-26",
                tags=["heritage", "sunrise", "architecture"]
            ),
            PhotoJournal(
                user_id=user.id,
                trip_id=None,
                caption="Intricate jharokhas of Hawa Mahal",
                image_url="https://images.unsplash.com/photo-1609137144822-7773db874dfa?auto=format&fit=crop&w=800&q=80",
                location_name="Hawa Mahal, Jaipur",
                date_taken="2026-10-27",
                tags=["royal", "pinkcity", "culture"]
            ),
            PhotoJournal(
                user_id=user.id,
                trip_id=None,
                caption="Traditional thali dinner experience",
                image_url="https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
                location_name="Chokhi Dhani, Jaipur",
                date_taken="2026-10-28",
                tags=["food", "thali", "culinary"]
            )
        ]
        for s in samples:
            db.add(s)
        db.commit()
        photos = samples

    return [PhotoJournalResponse.model_validate(p) for p in photos]

@router.post("/photos", response_model=PhotoJournalResponse)
def add_photo_journal(
    photo_in: PhotoJournalCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if photo_in.trip_id is not None:
        verify_trip_ownership(db, photo_in.trip_id, user)

    pj = PhotoJournal(
        user_id=user.id,
        trip_id=photo_in.trip_id,
        caption=photo_in.caption,
        image_url=photo_in.image_url,
        location_name=photo_in.location_name,
        date_taken=photo_in.date_taken or datetime.now().strftime("%Y-%m-%d"),
        tags=photo_in.tags
    )
    db.add(pj)
    db.commit()
    db.refresh(pj)
    return PhotoJournalResponse.model_validate(pj)

@router.delete("/photos/{photo_id}")
def delete_photo(
    photo_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    pj = db.query(PhotoJournal).filter(PhotoJournal.id == photo_id, PhotoJournal.user_id == user.id).first()
    if not pj:
        raise HTTPException(status_code=404, detail="Photo not found")
    db.delete(pj)
    db.commit()
    return {"message": "Photo removed from journal"}

@router.get("/reviews", response_model=List[ReviewResponse])
def get_reviews(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reviews = db.query(Review).filter(Review.user_id == user.id).order_by(Review.id.desc()).all()
    if not reviews:
        sample = Review(
            user_id=user.id,
            place_name="Amber Fort & Palace",
            rating=5.0,
            comment="Breathtaking mirror work inside Sheesh Mahal. Arrived at 08:30 AM and avoided all tourist bus crowds!",
            photos=["https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=400&q=80"]
        )
        db.add(sample)
        db.commit()
        db.refresh(sample)
        reviews = [sample]

    return [ReviewResponse.model_validate(r) for r in reviews]

@router.post("/reviews", response_model=ReviewResponse)
def create_review(
    review_in: ReviewCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rev = Review(
        user_id=user.id,
        destination_id=review_in.destination_id,
        place_name=review_in.place_name,
        rating=review_in.rating,
        comment=review_in.comment,
        photos=review_in.photos
    )
    db.add(rev)
    db.commit()
    db.refresh(rev)
    return ReviewResponse.model_validate(rev)
