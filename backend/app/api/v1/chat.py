from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.conversation import Conversation, Message
from app.schemas.chat import (
    MessageCreate,
    MessageResponse,
    ConversationCreate,
    ConversationResponse
)
from app.ai.travel_chat_service import TravelChatService

router = APIRouter(prefix="/chat", tags=["AI Chatbot & Voice Assistant"])

@router.get("/conversations", response_model=List[ConversationResponse])
def get_conversations(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    convs = db.query(Conversation).filter(Conversation.user_id == user.id).order_by(Conversation.updated_at.desc()).all()
    return [ConversationResponse.model_validate(c) for c in convs]

@router.post("/conversations", response_model=ConversationResponse)
def create_conversation(
    conv_in: ConversationCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conv = Conversation(
        user_id=user.id,
        title=conv_in.title or "Travel Exploration",
        language=conv_in.language or "en",
        context_type=conv_in.context_type or "general"
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return ConversationResponse.model_validate(conv)

@router.post("/conversations/{conversation_id}/messages", response_model=MessageResponse)
async def send_chat_message(
    conversation_id: int,
    msg_in: MessageCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conv = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == user.id
    ).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    # 1. Save user message
    user_msg = Message(
        conversation_id=conv.id,
        role="user",
        content=msg_in.content,
        language=msg_in.language or conv.language
    )
    db.add(user_msg)
    db.commit()
    db.refresh(user_msg)

    # 2. Retrieve recent history
    recent_msgs = db.query(Message).filter(Message.conversation_id == conv.id).order_by(Message.id.asc()).all()
    history = [{"role": m.role, "content": m.content} for m in recent_msgs]

    coords = None
    if msg_in.latitude is not None and msg_in.longitude is not None:
        coords = {"latitude": msg_in.latitude, "longitude": msg_in.longitude}

    # 3. Call AI Service
    try:
        ai_result = await TravelChatService.process_message(
            user_message=msg_in.content,
            history=history,
            user_coords=coords,
            language=msg_in.language or conv.language,
            current_destination=msg_in.current_destination
        )
    except RuntimeError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "AI chat is temporarily unavailable. "
                "Please try again later."
            )
        )

    # 4. Save assistant reply
    assistant_msg = Message(
        conversation_id=conv.id,
        role="assistant",
        content=ai_result["reply"],
        language=ai_result.get("language", "en"),
        metadata_json=ai_result.get("metadata", {})
    )
    db.add(assistant_msg)
    conv.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(assistant_msg)

    return MessageResponse.model_validate(assistant_msg)
