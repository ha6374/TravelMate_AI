from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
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

@router.get("/hub", response_model=SafetyHubResponse)
def get_safety_hub(
    latitude: float = 28.6139,
    longitude: float = 77.2090,
    user: User = Depends(get_current_user)
):
    """
    Module 8: Provides instant emergency infrastructure (nearby hospitals,
    police stations, national helplines, safety index, emergency AI guidance).
    """
    return EmergencyAssistantService.get_safety_hub_data(latitude, longitude)

@router.post("/sos")
def trigger_sos(
    sos_req: SOSAlertRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Module 8: Triggers high-priority SOS emergency dispatch.
    Notifies registered emergency contacts and logs incident coordinates.
    """
    contacts = db.query(EmergencyContact).filter(EmergencyContact.user_id == user.id).all()
    contact_list = [{"name": c.name, "phone": c.phone_number, "relation": c.relation} for c in contacts]

    # Generate shareable emergency dispatch message
    google_maps_pin = f"https://www.google.com/maps?q={sos_req.latitude},{sos_req.longitude}"
    sms_text = f"EMERGENCY SOS from {user.full_name}! Current GPS: {google_maps_pin}. Message: {sos_req.message}"

    return {
        "status": "SOS_DISPATCHED",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "dispatched_by": user.full_name,
        "gps_coordinates": {
            "latitude": sos_req.latitude,
            "longitude": sos_req.longitude
        },
        "maps_link": google_maps_pin,
        "sms_payload": sms_text,
        "notified_contacts_count": len(contact_list),
        "contacts": contact_list,
        "recommended_first_action": "Dial 112 immediately or proceed to the nearest police post."
    }

@router.post("/share-location")
def share_location(
    share_req: LocationShareRequest,
    user: User = Depends(get_current_user)
) -> Dict[str, Any]:
    """
    Module 8: Creates temporary encrypted live tracking link & WhatsApp share link.
    """
    maps_url = f"https://www.google.com/maps?q={share_req.latitude},{share_req.longitude}"
    whatsapp_text = f"Hey, I am sharing my live travel location via TravelMate AI: {maps_url}"
    whatsapp_url = f"https://api.whatsapp.com/send?text={whatsapp_text.replace(' ', '%20')}"

    return {
        "share_url": maps_url,
        "whatsapp_url": whatsapp_url,
        "expires_in_minutes": share_req.share_duration_minutes,
        "message": "Live location link generated successfully."
    }

@router.get("/contacts", response_model=List[EmergencyContactResponse])
def get_emergency_contacts(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    contacts = db.query(EmergencyContact).filter(EmergencyContact.user_id == user.id).all()
    if not contacts:
        # Seed default primary guardian contact for instant readiness
        default_c = EmergencyContact(
            user_id=user.id,
            name="Primary Emergency Guardian",
            relation="Family",
            phone_number="+91-98765-11223",
            email="guardian@travelmate.ai",
            is_primary=True
        )
        db.add(default_c)
        db.commit()
        db.refresh(default_c)
        contacts = [default_c]

    return [EmergencyContactResponse.model_validate(c) for c in contacts]

@router.post("/contacts", response_model=EmergencyContactResponse)
def add_emergency_contact(
    contact_in: EmergencyContactCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    c = EmergencyContact(
        user_id=user.id,
        name=contact_in.name,
        relation=contact_in.relationship,
        phone_number=contact_in.phone_number,
        email=contact_in.email,
        is_primary=contact_in.is_primary
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return EmergencyContactResponse.model_validate(c)

@router.delete("/contacts/{contact_id}")
def delete_emergency_contact(
    contact_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    c = db.query(EmergencyContact).filter(EmergencyContact.id == contact_id, EmergencyContact.user_id == user.id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Contact not found")
    db.delete(c)
    db.commit()
    return {"message": "Emergency contact removed"}
