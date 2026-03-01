import os
import sys

# Add parent directory to sys.path to allow imports from backend
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), 'backend')))

from backend.database import SessionLocal, engine
from backend import models, crud, scheduler
from backend.ml.prediction_service import predictor
from backend.ml.risk_engine import probability_to_tier
import datetime
import traceback

def test_prediction():
    # Ensure tables are created
    models.Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        print(f"Testing prediction at {datetime.datetime.now()}")
        
        # 1. Get raw predictions from ML service
        predictions_df = predictor.predict_all_live()
        print(f"Predictions obtained: {len(predictions_df)} rows")
        
        # 2. Convert to models and save to DB
        for _, row in predictions_df.iterrows():
            prob = row["predicted_outbreak_probability"]
            tier = probability_to_tier(prob)
            
            risk = models.DistrictRisk(
                district=row["district"],
                state=row["state"],
                disease=row["disease"],
                risk_score=prob,
                risk_tier=tier
            )
            db.add(risk)
            
        db.commit()
        print(f"Successfully updated risk scores for {len(predictions_df)} districts.")
        
    except Exception as e:
        with open("error.log", "w") as f:
            traceback.print_exc(file=f)
        print(f"Error during test: {e}")
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    test_prediction()
