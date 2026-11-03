from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.core.database import Base

class Trip(Base):
    __tablename__ = "trips"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    destination = Column(String, nullable=False)
    start_date = Column(String, nullable=False)
    end_date = Column(String, nullable=False)
    total_budget = Column(Float, default=0.0)
    budget_currency = Column(String, default="INR")
    party_type = Column(String, default="solo")  # solo, group, family, couple
    group_size = Column(Integer, default=1)
    notes = Column(Text, nullable=True)
    status = Column(String, default="planning")  # planning, active, completed, cancelled
    cover_image_url = Column(String, nullable=True)
    ai_generated = Column(JSON, nullable=True)  # structured raw plan from Gemini
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationships
    user = relationship("User", back_populates="trips")
    days = relationship("TripDay", back_populates="trip", cascade="all, delete-orphan", order_by="TripDay.day_number")
    expenses = relationship("Expense", back_populates="trip", cascade="all, delete-orphan")

class TripDay(Base):
    __tablename__ = "trip_days"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id"), nullable=False)
    day_number = Column(Integer, nullable=False)
    date = Column(String, nullable=True)
    theme = Column(String, nullable=True)
    summary = Column(Text, nullable=True)

    trip = relationship("Trip", back_populates="days")
    activities = relationship("Activity", back_populates="trip_day", cascade="all, delete-orphan", order_by="Activity.id")

class Activity(Base):
    __tablename__ = "activities"

    id = Column(Integer, primary_key=True, index=True)
    trip_day_id = Column(Integer, ForeignKey("trip_days.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    time_slot = Column(String, nullable=True)  # "09:00 AM", "Morning", "Afternoon", "Evening"
    location_name = Column(String, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    estimated_cost = Column(Float, default=0.0)
    booking_status = Column(String, default="not_booked")  # not_booked, reserved, confirmed
    category = Column(String, default="sightseeing")  # sightseeing, dining, transit, relaxation, adventure
    duration_hours = Column(Float, default=1.5)

    trip_day = relationship("TripDay", back_populates="activities")
