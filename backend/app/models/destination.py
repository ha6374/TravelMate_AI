from sqlalchemy import Column, Integer, String, Float, Text, ForeignKey, DateTime, JSON
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.core.database import Base

class Destination(Base):
    __tablename__ = "destinations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    country = Column(String, default="India")
    state = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    best_time_to_visit = Column(String, nullable=True)
    average_daily_cost = Column(Float, default=3000.0)
    tags = Column(JSON, default=list)  # ["heritage", "mountains", "beaches", "spiritual"]
    image_url = Column(String, nullable=True)
    rating = Column(Float, default=4.8)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

class SavedPlace(Base):
    __tablename__ = "saved_places"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    place_id = Column(String, nullable=True)
    address = Column(String, nullable=True)
    category = Column(String, default="attraction")
    rating = Column(Float, default=0.0)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="saved_places")
