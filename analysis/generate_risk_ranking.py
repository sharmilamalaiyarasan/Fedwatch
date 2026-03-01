# analysis/generate_risk_ranking.py

import sys
from pathlib import Path

# ---------------------------------------------------
# FIX PYTHON PATH (so api module is found)
# ---------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.append(str(BASE_DIR))

# ---------------------------------------------------
# IMPORTS
# ---------------------------------------------------
import pandas as pd
from api.prediction_service import predictor

# ---------------------------------------------------
# OUTPUT CONFIG
# ---------------------------------------------------
OUTPUT_PATH = BASE_DIR / "analysis_outputs" / "south_india_risk_ranking.csv"


# ---------------------------------------------------
# RISK CATEGORY FUNCTION
# ---------------------------------------------------
def categorize_risk(prob):
    if prob >= 0.40:
        return "High Risk"
    elif prob >= 0.20:
        return "Moderate Risk"
    else:
        return "Low Risk"

# ---------------------------------------------------
# MAIN FUNCTION
# ---------------------------------------------------
def main():
    print("🔮 Generating outbreak risk predictions...")

    results_df = predictor.predict_all_live()

    if results_df.empty:
        print("❌ No predictions generated.")
        return

    # Add risk category
    results_df["risk_level"] = results_df[
        "predicted_outbreak_probability"
    ].apply(categorize_risk)

    # Sort by probability descending
    results_df = results_df.sort_values(
        "predicted_outbreak_probability",
        ascending=False
    )

    # Create folder if not exists
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

    # Save file
    results_df.to_csv(OUTPUT_PATH, index=False)

    print("✅ Risk ranking generated successfully!")
    print("\n🔝 Top 10 High Risk Districts:\n")
    print(results_df.head(10))


# ---------------------------------------------------
# RUN
# ---------------------------------------------------
if __name__ == "__main__":
    main()