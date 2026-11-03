from sqlalchemy import Column, Integer, String, Float, Text, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.core.database import Base

class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    category = Column(String, default="other")  # accommodation, food, transportation, activity, shopping, emergency, other
    amount = Column(Float, nullable=False)
    currency = Column(String, default="INR")
    description = Column(String, nullable=False)
    date = Column(String, nullable=False)  # YYYY-MM-DD
    payment_method = Column(String, default="upi")  # upi, cash, card, net_banking
    notes = Column(Text, nullable=True)
    receipt_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    trip = relationship("Trip", back_populates="expenses")
