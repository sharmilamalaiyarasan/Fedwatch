from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session
from .database import SessionLocal, engine
from . import models, crud
from .ml.prediction_service import predictor
from .ml.risk_engine import probability_to_tier
import pandas as pd
import datetime

def run_weekly_prediction():
    db = SessionLocal()
    try:
        print(f"Running weekly prediction at {datetime.datetime.now()}")
        
        # 1. Get raw predictions from ML service
        predictions_df = predictor.predict_all_live()
        
        # 2. Convert to models and save to DB
        seen_keys = set()
        for _, row in predictions_df.iterrows():
            prob = row["predicted_outbreak_probability"]
            tier = probability_to_tier(prob)
            
            # Normalize district/state/disease name
            # Strip whitespace and title case for consistency
            district_name = str(row["district"]).strip().title()
            state_name = str(row["state"]).strip().title()
            disease_name = str(row.get("disease", "Dengue")).strip().title()

            key = (state_name, district_name, disease_name)
            if key in seen_keys:
                continue
            seen_keys.add(key)

            # Check if record exists (Upsert logic)
            existing = db.query(models.DistrictRisk).filter_by(
                state=state_name,
                district=district_name,
                disease=disease_name
            ).first()

            if existing:
                existing.risk_score = prob
                existing.risk_tier = tier
                existing.timestamp = datetime.datetime.now()
            else:
                risk = models.DistrictRisk(
                    district=district_name,
                    state=state_name,
                    disease=disease_name,
                    risk_score=prob,
                    risk_tier=tier
                )
                db.add(risk)
            
        db.commit()
        print(f"Successfully updated risk scores for {len(predictions_df)} districts.")
        
    except Exception as e:
        print(f"Error during weekly prediction: {e}")
        db.rollback()
    finally:
        db.close()

def start_scheduler():
    scheduler = BackgroundScheduler()
    # Run immediately on start AND then every week
    scheduler.add_job(run_weekly_prediction, 'interval', weeks=1, next_run_time=datetime.datetime.now())
    scheduler.start()
