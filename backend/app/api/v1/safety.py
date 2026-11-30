from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from datetime import datetime, timezone
from urllib.parse import quote_plus
import math

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.safety import EmergencyContact
from app.schemas.safety import (
    EmergencyContactCreate,
    EmergencyContactResponse,
    SOSAlertRequest,
    LocationShareRequest,
    SafetyHubResponse
)
from app.ai.emergency_assistant_service import EmergencyAssistantService

router = APIRouter(prefix="/safety", tags=["Safety & SOS Emergency Hub"])

def validate_coordinates(latitude: float, longitude: float):
    if not math.isfinite(latitude) or not math.isfinite(longitude):
        raise HTTPException(status_code=422, detail="Coordinates must be finite numbers.")
    if not -90 <= latitude <= 90 or not -180 <= longitude <= 180:
        raise HTTPException(status_code=422, detail="Coordinates are outside valid ranges.")

@router.get("/hub", response_model=SafetyHubResponse)
async def get_safety_hub(
    latitude: float,
    longitude: float,
    user: User = Depends(get_current_user)
):
    validate_coordinates(latitude, longitude)
    try:
        return await EmergencyAssistantService.get_safety_hub_data(latitude, longitude)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

@router.post("/sos")
def trigger_sos(
    sos_req: SOSAlertRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    validate_coordinates(sos_req.latitude, sos_req.longitude)

    contacts = db.query(EmergencyContact).filter(
        EmergencyContact.user_id == user.id
    ).all()

    maps_url = f"https://www.google.com/maps?q={sos_req.latitude},{sos_req.longitude}"
    message = (
        f"EMERGENCY SOS. I need assistance. "
        f"Location: {maps_url}. "
        f"Message: {sos_req.message or 'Urgent assistance required.'}"
    )

    return {
        "status": "NOT_DISPATCHED",
        "dispatch_configured": False,
        "external_delivery_status": "not_configured",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "gps_coordinates": {
            "latitude": sos_req.latitude,
            "longitude": sos_req.longitude
        },
        "maps_link": maps_url,
        "sms_payload": message,
        "registered_contacts_count": len(contacts),
        "contacts": [
            {"name": c.name, "phone": c.phone_number, "relation": c.relation}
            for c in contacts
        ],
        "message": (
            "No emergency alert was sent. Copy this message and send it yourself, "
            "or call 112 immediately if you need emergency assistance."
        ),
        "recommended_first_action": "Call 112 for immediate emergency assistance."
    }

@router.post("/share-location")
def share_location(
    share_req: LocationShareRequest,
    user: User = Depends(get_current_user)
) -> Dict[str, Any]:
    validate_coordinates(share_req.latitude, share_req.longitude)

    maps_url = f"https://www.google.com/maps?q={share_req.latitude},{share_req.longitude}"
    text = f"My current location: {maps_url}"
    whatsapp_url = f"https://api.whatsapp.com/send?text={quote_plus(text)}"

    return {
        "share_url": maps_url,
        "whatsapp_url": whatsapp_url,
        "live_tracking": False,
        "expires_in_minutes": None,
        "message": "A static location link was prepared. It does not provide live tracking."
    }

@router.get("/contacts", response_model=List[EmergencyContactResponse])
def get_emergency_contacts(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    contacts = db.query(EmergencyContact).filter(
        EmergencyContact.user_id == user.id
    ).all()
    return [EmergencyContactResponse.model_validate(c) for c in contacts]

@router.post("/contacts", response_model=EmergencyContactResponse)
def add_emergency_contact(
    contact_in: EmergencyContactCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    contact = EmergencyContact(
        user_id=user.id,
        name=contact_in.name,
        relation=contact_in.relationship,
        phone_number=contact_in.phone_number,
        email=contact_in.email,
        is_primary=contact_in.is_primary
    )
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return EmergencyContactResponse.model_validate(contact)

@router.delete("/contacts/{contact_id}")
def delete_emergency_contact(
    contact_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    contact = db.query(EmergencyContact).filter(
        EmergencyContact.id == contact_id,
        EmergencyContact.user_id == user.id
    ).first()

    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")

    db.delete(contact)
    db.commit()
    return {"message": "Emergency contact removed"}
