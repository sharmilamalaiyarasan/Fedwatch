# api/risk_engine.py

def probability_to_tier(prob: float) -> str:
    if prob < 0.2:
        return "Low"
    elif prob < 0.5:
        return "Moderate"
    elif prob < 0.75:
        return "High"
    else:
        return "Critical"