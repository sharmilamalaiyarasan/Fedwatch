
import pandas as pd
import numpy as np
import sys
import os
from pathlib import Path

# Add backend to path so we can import ml modules
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), 'backend')))

from ml.prediction_service import predictor
from ml.risk_engine import probability_to_tier

def generate_predictions(input_path, output_path):
    print(f"Generating predictions for {input_path}...")
    df = pd.read_csv(input_path)
    
    # Normalize inputs immediately
    df["state"] = df["state"].astype(str).str.strip().str.title()
    df["district"] = df["district"].astype(str).str.strip().str.title()
    df["disease"] = df["disease"].astype(str).str.strip().str.title()
    
    # Ensure date is datetime
    df["date"] = pd.to_datetime(df["date"])
    
    # Group by state, district, disease
    grouped = df.groupby(["state", "district", "disease"])
    
    results = []
    
    for (state, district, disease), group in grouped:
        prob = predictor.predict_latest(group)
        tier = probability_to_tier(prob)
        
        results.append({
            "state": state,
            "district": district,
            "disease": disease,
            "predicted_risk_score": prob,
            "risk_tier": tier,
            "date": group["date"].max() # Latest date
        })
    
    res_df = pd.DataFrame(results)
    res_df.to_csv(output_path, index=False)
    print(f"Saved {len(res_df)} predictions to {output_path}")

if __name__ == "__main__":
    data_dir = Path("data")
    
    # 1. Process Live Data
    live_input = data_dir / "live_idsp_timeseries.csv"
    live_output = data_dir / "live_idsp_predictions.csv" # I'll use this and then maybe rename or update crud
    generate_predictions(live_input, live_output)
    
    # 2. Process Model Data
    model_input = data_dir / "disease_data_future.csv"
    model_output = data_dir / "synthetic_predictions.csv"
    generate_predictions(model_input, model_output)
