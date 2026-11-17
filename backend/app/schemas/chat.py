from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime

class MessageCreate(BaseModel):
    content: str
    language: Optional[str] = "en"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    current_destination: Optional[str] = None

class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    role: str
    content: str
    language: str
    metadata_json: Optional[Dict[str, Any]] = {}
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class ConversationCreate(BaseModel):
    title: Optional[str] = "New Travel Discussion"
    language: Optional[str] = "en"
    context_type: Optional[str] = "general"

class ConversationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    language: str
    context_type: str
    created_at: datetime
    updated_at: datetime
    messages: List[MessageResponse] = []
    model_config = ConfigDict(from_attributes=True)
