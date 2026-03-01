# api/ranking_engine.py

import pandas as pd
from .prediction_service import predictor
from .risk_engine import probability_to_tier

def rank_districts(df: pd.DataFrame, top_n: int = 50):
    """
    df must contain:
    - district column
    - all model feature columns
    """

    feature_cols = predictor.scaler.feature_names_in_

    # Predict probabilities
    X = df[feature_cols]
    X_scaled = predictor.scaler.transform(X)
    probs = predictor.model.predict_proba(X_scaled)[:, 1]

    df["outbreak_probability_4w"] = probs
    df["risk_tier"] = df["outbreak_probability_4w"].apply(probability_to_tier)

    # Sort descending
    df = df.sort_values("outbreak_probability_4w", ascending=False)

    return df.head(top_n)