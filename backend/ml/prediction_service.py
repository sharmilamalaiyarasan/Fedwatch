# api/prediction_service.py

import joblib
import numpy as np
import pandas as pd
from pathlib import Path

# ---------------------------------------------------
# PATH CONFIG
# ---------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent.parent
MODEL_PATH = BASE_DIR / "models" / "logistic_v2_model.pkl"
SCALER_PATH = BASE_DIR / "models" / "logistic_v2_scaler.pkl"
LIVE_DATA_PATH = BASE_DIR / "data" / "live_idsp_timeseries.csv"

# ---------------------------------------------------
# MODEL CLASS
# ---------------------------------------------------

class OutbreakPredictor:
    def __init__(self):
        self.model = joblib.load(MODEL_PATH)
        self.scaler = joblib.load(SCALER_PATH)

        self.feature_cols = [
            "weekly_growth_rate",
            "seasonal_baseline_deviation",
            "is_monsoon",
            "lag_1wk_cases",
            "lag_2wk_cases",
            "rolling_4wk_avg_cases",
            "rolling_8wk_avg_cases",
            "cases_per_100k",
            "temperature",
            "humidity",
            "population_density"
        ]

    # ---------------------------------------------------
    # FEATURE ENGINEERING FROM LIVE IDSP
    # ---------------------------------------------------

    def build_features(self, df: pd.DataFrame):
        df = df.sort_values("date")

        # Lag features
        df["lag_1wk_cases"] = df["weekly_cases"].shift(1)
        df["lag_2wk_cases"] = df["weekly_cases"].shift(2)

        # Rolling averages
        df["rolling_4wk_avg_cases"] = df["weekly_cases"].rolling(4).mean()
        df["rolling_8wk_avg_cases"] = df["weekly_cases"].rolling(8).mean()

        # Weekly growth rate
        df["weekly_growth_rate"] = (
            (df["weekly_cases"] - df["lag_1wk_cases"]) /
            (df["lag_1wk_cases"].replace(0, np.nan))
        ).fillna(0)

        # Seasonal deviation (simplified proxy)
        seasonal_mean = df["weekly_cases"].mean()
        df["seasonal_baseline_deviation"] = (
            df["weekly_cases"] - seasonal_mean
        ) / (seasonal_mean if seasonal_mean != 0 else 1)

        # Monsoon indicator (June–Sept)
        df["month"] = pd.to_datetime(df["date"]).dt.month
        df["is_monsoon"] = df["month"].apply(lambda x: 1 if 6 <= x <= 9 else 0)

        # Cases per 100k (dummy population assumption if missing)
        if "population_density" not in df.columns:
            df["population_density"] = 1000  # fallback

        population_proxy = 100000  # adjust if real population available
        df["cases_per_100k"] = (df["weekly_cases"] / population_proxy) * 100000

        # Weather fallback (replace later with real API)
        if "temperature" not in df.columns:
            df["temperature"] = 30
        if "humidity" not in df.columns:
            df["humidity"] = 75

        df = df.dropna()

        return df

    # ---------------------------------------------------
    # PREDICTION FOR SINGLE DISTRICT-DISEASE
    # ---------------------------------------------------

    def predict_latest(self, district_df: pd.DataFrame) -> float:

        district_df = self.build_features(district_df)

        if district_df.empty:
            return 0.0

        latest_row = district_df.iloc[-1]

        X = np.array([[latest_row[col] for col in self.feature_cols]])
        X_scaled = self.scaler.transform(X)

        prob = self.model.predict_proba(X_scaled)[0][1]

        # ---------------------------------------------------
        # SPIKE DETECTION BOOST
        # ---------------------------------------------------

        growth = latest_row["weekly_growth_rate"]
        lag_cases = latest_row["lag_1wk_cases"]
        rolling_4wk = latest_row["rolling_4wk_avg_cases"]

        # Rule-based boost
        if growth > 0.5 and lag_cases > 5:
            prob += 0.15

        if rolling_4wk > 10:
            prob += 0.10

        # Cap probability at 1
        prob = min(prob, 1.0)

        return float(prob)

    # ---------------------------------------------------
    # BULK PREDICTION FOR ALL DISTRICTS
    # ---------------------------------------------------

    def predict_all_live(self):
        df = pd.read_csv(LIVE_DATA_PATH)
        df["date"] = pd.to_datetime(df["date"])

        results = []

        grouped = df.groupby(["state", "district", "disease"])

        for (state, district, disease), group in grouped:
            prob = self.predict_latest(group)

            results.append({
                "state": state,
                "district": district,
                "disease": disease,
                "predicted_outbreak_probability": prob
            })

        return pd.DataFrame(results)


# ---------------------------------------------------
# GLOBAL INSTANCE
# ---------------------------------------------------

predictor = OutbreakPredictor()