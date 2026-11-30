from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.deps import get_current_user, verify_trip_ownership
from app.models.user import User
from app.models.expense import Expense
from app.models.history import PhotoJournal, Review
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
    Returns an after-travel summary based on recorded expenses and trip photos.
    Reviews and visited places are not attributed unless the data model supports it.
    """
    trip = verify_trip_ownership(db, trip_id, user)

    expenses = db.query(Expense).filter(Expense.trip_id == trip.id, Expense.user_id == user.id).all()
    photos_count = db.query(PhotoJournal).filter(
        PhotoJournal.user_id == user.id,
        PhotoJournal.trip_id == trip.id
    ).count()

    # Reviews do not currently have a trip_id field, so they cannot
    # be accurately attributed to this trip.
    return TravelSummaryService.generate_post_trip_summary(
        trip, expenses, photos_count, reviews_count=0
    )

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
        date_taken=photo_in.date_taken,
        tags=photo_in.tags
    )
    try:
        db.add(pj)
        db.commit()
        db.refresh(pj)
        return PhotoJournalResponse.model_validate(pj)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save photo journal entry."
        )

@router.delete("/photos/{photo_id}")
def delete_photo(
    photo_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    pj = db.query(PhotoJournal).filter(PhotoJournal.id == photo_id, PhotoJournal.user_id == user.id).first()
    if not pj:
        raise HTTPException(status_code=404, detail="Photo not found")
    try:
        db.delete(pj)
        db.commit()
        return {"message": "Photo removed from journal"}
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to delete photo journal entry."
        )

@router.get("/reviews", response_model=List[ReviewResponse])
def get_reviews(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reviews = db.query(Review).filter(Review.user_id == user.id).order_by(Review.id.desc()).all()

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
    try:
        db.add(rev)
        db.commit()
        db.refresh(rev)
        return ReviewResponse.model_validate(rev)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save review."
        )
