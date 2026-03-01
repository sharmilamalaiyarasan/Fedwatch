from sqlalchemy.orm import Session
from . import models, auth
from pydantic import BaseModel
import pandas as pd
from datetime import datetime

class UserCreate(BaseModel):
    email: str
    password: str
    state: str
    district: str

class UserUpdate(BaseModel):
    state: str
    district: str

class PasswordUpdate(BaseModel):
    current_password: str
    new_password: str

def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()

def create_user(db: Session, user: UserCreate):
    hashed_password = auth.get_password_hash(user.password)
    db_user = models.User(
        email=user.email, 
        hashed_password=hashed_password,
        state=user.state,
        district=user.district
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def update_user(db: Session, email: str, user_update: UserUpdate):
    db_user = get_user_by_email(db, email)
    if db_user:
        db_user.state = user_update.state
        db_user.district = user_update.district
        db.commit()
        db.refresh(db_user)
    return db_user

def update_password(db: Session, email: str, pw_update: PasswordUpdate):
    db_user = get_user_by_email(db, email)
    if not db_user:
        return None
    
    if not auth.verify_password(pw_update.current_password, db_user.hashed_password):
        return False # Password mismatch
        
    db_user.hashed_password = auth.get_password_hash(pw_update.new_password)
    db.commit()
    db.refresh(db_user)
    return True

def get_all_risks_by_district(db: Session, district: str, state: str):
    # Normalize input
    district = district.strip().title()
    state = state.strip().title()
    return db.query(models.DistrictRisk).filter(
        models.DistrictRisk.district == district,
        models.DistrictRisk.state == state
    ).all()

def get_top_risks(db: Session, limit: int = 500):
    """
    Returns districts ranked by highest overall risk score.
    Uses the same hybrid CSV data as map-data for consistency.
    Returns all districts (no hard cap) so IDSP filter works regardless of score rank.
    """
    try:
        all_districts = get_map_data(db)
        # Sort by overall risk score descending
        sorted_districts = sorted(all_districts, key=lambda x: x["overall_risk_score"], reverse=True)
        # Flatten to a simple list for the rankings table
        result = []
        for d in sorted_districts:
            # Pick the highest-risk disease for display
            diseases = d.get("diseases", [])
            top_disease = diseases[0]["disease"] if diseases else "Unknown"
            result.append({
                "district": d["district"],
                "state": d["state"],
                "disease": top_disease,
                "risk_score": round(d["overall_risk_score"], 4),
                "risk_tier": d["overall_risk_tier"],
                "data_source": d.get("data_source", "Model Estimate")
            })
        return result
    except Exception as e:
        print(f"Error in get_top_risks: {e}")
        return []


TARGET_STATES = [
    "Kerala",
    "Karnataka",
    "Tamil Nadu",
    "Telangana",
    "Andhra Pradesh"
]

def normalize_text(value):
    return str(value).strip().title()

def get_map_data(db: Session = None):
    """
    Production-grade hybrid merge logic.
    Live IDSP data prioritizes over Model Estimates.
    """
    try:
        # Load pre-processed predictions
        live_df = pd.read_csv("data/live_idsp_predictions.csv")
        model_df = pd.read_csv("data/synthetic_predictions.csv")
    except Exception as e:
        print(f"Error loading CSVs: {e}")
        return []

    # Normalize names
    live_df["state_norm"] = live_df["state"].apply(normalize_text)
    live_df["district_norm"] = live_df["district"].apply(normalize_text)
    model_df["state_norm"] = model_df["state"].apply(normalize_text)
    model_df["district_norm"] = model_df["district"].apply(normalize_text)

    # Filter target states
    live_df = live_df[live_df["state"].isin(TARGET_STATES)]
    model_df = model_df[model_df["state"].isin(TARGET_STATES)]

    # Identify districts covered by live data
    live_keys = set(zip(live_df["state_norm"], live_df["district_norm"]))
    
    districts = {}

    # 1. Process Model Data (Base layer)
    for _, row in model_df.iterrows():
        key = (row["state_norm"], row["district_norm"])
        
        # Skip if live data exists (Live overrides Model)
        if key in live_keys:
            continue
            
        if key not in districts:
            districts[key] = {
                "state": row["state"],
                "district": row["district"],
                "overall_risk_score": 0.0,
                "overall_risk_tier": "Low",
                "diseases": [],
                "last_updated": str(row.get("date", datetime.now().isoformat())),
                "data_source": "Model Estimate"
            }
        
        districts[key]["diseases"].append({
            "disease": row["disease"],
            "risk_score": round(float(row["predicted_risk_score"]), 4),
            "risk_tier": row["risk_tier"]
        })
        
        if row["predicted_risk_score"] > districts[key]["overall_risk_score"]:
            districts[key]["overall_risk_score"] = float(row["predicted_risk_score"])
            districts[key]["overall_risk_tier"] = row["risk_tier"]

    # 2. Process Live Data (Override layer)
    for _, row in live_df.iterrows():
        key = (row["state_norm"], row["district_norm"])
        
        if key not in districts:
            districts[key] = {
                "state": row["state"],
                "district": row["district"],
                "overall_risk_score": 0.0,
                "overall_risk_tier": "Low",
                "diseases": [],
                "last_updated": str(row.get("date", datetime.now().isoformat())),
                "data_source": "Live IDSP"
            }
        
        districts[key]["diseases"].append({
            "disease": row["disease"],
            "risk_score": round(float(row["predicted_risk_score"]), 4),
            "risk_tier": row["risk_tier"]
        })
        
        if row["predicted_risk_score"] > districts[key]["overall_risk_score"]:
            districts[key]["overall_risk_score"] = float(row["predicted_risk_score"])
            districts[key]["overall_risk_tier"] = row["risk_tier"]

    return list(districts.values())

def get_risk_trend(state: str, district: str):
    """
    Returns detailed weekly case trends for a specific district.
    """
    try:
        # Load timeseries
        df = pd.read_csv("data/live_idsp_timeseries.csv")
        
        # Normalize for matching
        state_norm = normalize_text(state)
        district_norm = normalize_text(district)
        
        df["state_match"] = df["state"].apply(normalize_text)
        df["district_match"] = df["district"].apply(normalize_text)
        
        # Filter
        mask = (df["state_match"] == state_norm) & (df["district_match"] == district_norm)
        subset = df[mask].copy()
        
        if subset.empty:
            return []
            
        # Ensure date is sorted
        subset["date"] = pd.to_datetime(subset["date"])
        
        # Pivot by disease
        pivot = subset.pivot_table(
            index="date", 
            columns="disease", 
            values="weekly_cases", 
            aggfunc="sum"
        ).fillna(0)
        
        pivot = pivot.sort_index().reset_index()
        
        # Format for frontend
        result = []
        for _, row in pivot.iterrows():
            entry = {"date": row["date"].strftime("%Y-%m-%d")}
            for disease in pivot.columns:
                if disease != "date":
                    entry[disease] = int(row[disease])
            result.append(entry)
            
        return result
        
    except Exception as e:
        print(f"Error in get_risk_trend: {e}")
        return []
