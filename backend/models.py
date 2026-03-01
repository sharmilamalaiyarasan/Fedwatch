from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.sql import func
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    state = Column(String)
    district = Column(String)

class DistrictRisk(Base):
    __tablename__ = "district_risk"

    id = Column(Integer, primary_key=True, index=True)
    district = Column(String, index=True)
    state = Column(String, index=True)
    disease = Column(String, index=True)
    risk_score = Column(Float)
    risk_tier = Column(String)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    __table_args__ = (
        UniqueConstraint("state", "district", "disease", name="unique_prediction"),
    )

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    message = Column(String)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
