from fastapi.middleware.cors import CORSMiddleware
import os
os.environ["FOR_DISABLE_CONSOLE_CTRL_HANDLER"] = "1"

from fastapi import FastAPI, Depends, HTTPException, status
from sqlalchemy.orm import Session
from . import models, database, crud, auth, scheduler
from pydantic import BaseModel
from typing import List

# Create database tables
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="FedWatch Outbreak Intelligence API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with specific frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Start background scheduler
@app.on_event("startup")
def startup_event():
    scheduler.start_scheduler()

class UserCreate(BaseModel):
    email: str
    password: str
    state: str
    district: str

class UserOut(BaseModel):
    email: str
    state: str
    district: str

    class Config:
        from_attributes = True

class DiseaseRisk(BaseModel):
    disease: str
    risk_score: float
    risk_tier: str

class DistrictRiskOut(BaseModel):
    district: str
    state: str
    diseases: List[DiseaseRisk]

class MapDistrictData(BaseModel):
    state: str
    district: str
    overall_risk_score: float
    overall_risk_tier: str
    diseases: List[DiseaseRisk]
    last_updated: str
    data_source: str

class Token(BaseModel):
    access_token: str
    token_type: str

@app.post("/register", response_model=UserOut)
def register_user(user: UserCreate, db: Session = Depends(database.get_db)):
    db_user = crud.get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    return crud.create_user(db=db, user=user)

@app.post("/login", response_model=Token)
def login_for_access_token(email: str, password: str, db: Session = Depends(database.get_db)):
    user = crud.get_user_by_email(db, email=email)
    if not user or not auth.verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/risk/{state}/{district}", response_model=DistrictRiskOut)
def get_risk(state: str, district: str, db: Session = Depends(database.get_db)):
    """
    Reads all stored risks for a district from DB.
    """
    risks = crud.get_all_risks_by_district(db, district=district, state=state)
    if not risks:
        raise HTTPException(status_code=404, detail="Risk data not found for this district")
    
    return {
        "district": risks[0].district,
        "state": risks[0].state,
        "diseases": [
            {
                "disease": r.disease,
                "risk_score": round(r.risk_score, 4),
                "risk_tier": r.risk_tier
            } for r in risks
        ]
    }

@app.get("/risk-trend/{state}/{district}")
def get_risk_trend(state: str, district: str):
    """
    Returns weekly case trends for a specific district.
    """
    return crud.get_risk_trend(state=state, district=district)

@app.get("/rank-districts", response_model=List[dict])
def get_rankings(db: Session = Depends(database.get_db)):
    """
    Returns top 50 high-risk districts from DB.
    """
    top_risks = crud.get_top_risks(db)
    return top_risks

@app.get("/map-data", response_model=List[MapDistrictData])
def get_map_data(db: Session = Depends(database.get_db)):
    """
    Returns aggregated district risks for map visualization.
    """
    return crud.get_map_data(db)

@app.get("/alerts", response_model=List[dict])
def get_alerts(db: Session = Depends(database.get_db)):
    """
    Returns all alerts from DB.
    """
    alerts = db.query(models.Alert).order_by(models.Alert.timestamp.desc()).all()
    return [{"user_id": a.user_id, "message": a.message, "timestamp": a.timestamp} for a in alerts]

@app.get("/profile", response_model=UserOut)
def get_profile(email: str, db: Session = Depends(database.get_db)):
    """
    Get user profile by email.
    """
    user = crud.get_user_by_email(db, email=email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@app.put("/update-profile", response_model=UserOut)
def update_profile(email: str, user_update: crud.UserUpdate, db: Session = Depends(database.get_db)):
    """
    Update user profile data.
    """
    updated_user = crud.update_user(db, email=email, user_update=user_update)
    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")
    return updated_user

@app.post("/update-password")
def update_password(email: str, pw_update: crud.PasswordUpdate, db: Session = Depends(database.get_db)):
    """
    Securely update user password.
    """
    result = crud.update_password(db, email=email, pw_update=pw_update)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    if result is False:
        raise HTTPException(status_code=400, detail="Current password incorrect")
    return {"message": "Password updated successfully"}

@app.get("/my-alerts/{state}/{district}")
def get_my_alerts(state: str, district: str, db: Session = Depends(database.get_db)):
    """
    Returns personalized emergency alerts for a user's district
    based on current risk tiers.
    """
    from datetime import datetime
    risks = crud.get_all_risks_by_district(db, district=district, state=state)
    
    alerts = []
    
    # If no DB data, fall back to hybrid map data
    if not risks:
        all_map = crud.get_map_data(db)
        district_norm = district.strip().lower()
        state_norm = state.strip().lower()
        match = next((d for d in all_map if d["district"].lower() == district_norm and d["state"].lower() == state_norm), None)
        if match:
            for dis in match.get("diseases", []):
                if dis["risk_tier"] in ("High", "Critical"):
                    alerts.append({
                        "district": match["district"],
                        "state": match["state"],
                        "disease": dis["disease"],
                        "risk_tier": dis["risk_tier"],
                        "risk_score": dis["risk_score"],
                        "message": f"⚠️ {dis['risk_tier'].upper()} ALERT: {dis['disease']} risk is elevated in {match['district']}, {match['state']}. Immediate preventive action recommended.",
                        "timestamp": match.get("last_updated", datetime.now().isoformat()),
                        "data_source": match.get("data_source", "Model Estimate")
                    })
        return alerts

    # Generate alerts from DB risk data
    for r in risks:
        if r.risk_tier in ("High", "Critical"):
            alerts.append({
                "district": r.district,
                "state": r.state,
                "disease": r.disease,
                "risk_tier": r.risk_tier,
                "risk_score": round(r.risk_score, 4),
                "message": f"⚠️ {r.risk_tier.upper()} ALERT: {r.disease} risk detected in {r.district}, {r.state}. Outbreak probability at {round(r.risk_score*100, 1)}%. Take immediate precautions.",
                "timestamp": datetime.now().isoformat(),
                "data_source": "Live IDSP"
            })
    
    return alerts
