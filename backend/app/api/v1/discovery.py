from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.destination import SavedPlace
from app.schemas.discovery import DiscoveryResponse, NearbySearchRequest, PlaceItem
from app.integrations.google_maps import GoogleMapsService

router = APIRouter(prefix="/discovery", tags=["Nearby Discovery & Saved Places"])

@router.post("/nearby", response_model=DiscoveryResponse)
async def search_nearby(req: NearbySearchRequest):
    """
    Module 4: Search nearby points of interest with multi-factor filters
    (Category, Rating, Distance, Price Level, Open Status, Keywords).
    Powered by Google Places API with verified fallback engine.
    """
    res = await GoogleMapsService.search_nearby(
        lat=req.latitude,
        lng=req.longitude,
        category=req.category,
        radius_meters=req.radius_meters,
        min_rating=req.min_rating or 0.0,
        price_level=req.price_level,
        open_now=req.open_now or False,
        keyword=req.keyword
    )
    return res

@router.get("/saved-places", response_model=List[dict])
def get_saved_places(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    places = db.query(SavedPlace).filter(SavedPlace.user_id == user.id).order_by(SavedPlace.id.desc()).all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "place_id": p.place_id,
            "address": p.address,
            "category": p.category,
            "rating": p.rating,
            "latitude": p.latitude,
            "longitude": p.longitude,
            "notes": p.notes,
            "created_at": p.created_at
        }
        for p in places
    ]

@router.post("/saved-places")
def save_place(
    place: dict,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sp = SavedPlace(
        user_id=user.id,
        name=place.get("name", "Saved Place"),
        place_id=place.get("id"),
        address=place.get("address"),
        category=place.get("category", "attraction"),
        rating=float(place.get("rating", 4.5)),
        latitude=float(place.get("latitude", 0.0)),
        longitude=float(place.get("longitude", 0.0)),
        notes=place.get("notes")
    )
    db.add(sp)
    db.commit()
    db.refresh(sp)
    return {"message": "Place saved successfully", "id": sp.id}

@router.delete("/saved-places/{place_id}")
def delete_saved_place(
    place_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sp = db.query(SavedPlace).filter(SavedPlace.id == place_id, SavedPlace.user_id == user.id).first()
    if not sp:
        raise HTTPException(status_code=404, detail="Saved place not found")
    db.delete(sp)
    db.commit()
    return {"message": "Saved place removed"}
