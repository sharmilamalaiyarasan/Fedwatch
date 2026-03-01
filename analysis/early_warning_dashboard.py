import pandas as pd
import numpy as np
import torch
import joblib
import matplotlib.pyplot as plt
from pathlib import Path

print("[Dashboard] Loading dataset...")

# -------------------------
# Paths
# -------------------------
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "disease_data_future.csv"
MODEL_PATH = BASE_DIR / "models" / "lstm_v3_model.pt"
SCALER_PATH = BASE_DIR / "models" / "lstm_v3_scaler.pkl"
OUTPUT_DIR = BASE_DIR / "analysis_outputs"
OUTPUT_DIR.mkdir(exist_ok=True)

# -------------------------
# Load Data
# -------------------------
df = pd.read_csv(DATA_PATH, parse_dates=["date"])

# -------------------------
# Feature Columns
# -------------------------
FEATURE_COLS = [
    'weekly_growth_rate',
    'seasonal_baseline_deviation',
    'is_monsoon',
    'lag_1wk_cases',
    'lag_2wk_cases',
    'rolling_4wk_avg_cases',
    'rolling_8wk_avg_cases',
    'cases_per_100k',
    'temperature',
    'humidity',
    'population_density'
]

# -------------------------
# Load Scaler + Model
# -------------------------
print("[Dashboard] Loading model...")
scaler = joblib.load(SCALER_PATH)

class LSTMModel(torch.nn.Module):
    def __init__(self, input_size):
        super().__init__()
        self.lstm = torch.nn.LSTM(input_size, 64, batch_first=True)
        self.fc = torch.nn.Linear(64, 1)
        self.sigmoid = torch.nn.Sigmoid()

    def forward(self, x):
        out, _ = self.lstm(x)
        out = out[:, -1, :]
        out = self.fc(out)
        return self.sigmoid(out)

model = LSTMModel(len(FEATURE_COLS))
model.load_state_dict(torch.load(MODEL_PATH))
model.eval()

# -------------------------
# Scale Features
# -------------------------
X_scaled = scaler.transform(df[FEATURE_COLS])
X_tensor = torch.tensor(X_scaled, dtype=torch.float32).unsqueeze(1)

# -------------------------
# Predict
# -------------------------
print("[Dashboard] Predicting outbreak probabilities...")
with torch.no_grad():
    preds = model(X_tensor).numpy().flatten()

df["predicted_prob"] = preds

# -------------------------
# Risk Tier Classification
# -------------------------
def risk_category(p):
    if p > 0.8:
        return "Critical"
    elif p > 0.6:
        return "High"
    elif p > 0.4:
        return "Medium"
    else:
        return "Low"

df["risk_tier"] = df["predicted_prob"].apply(risk_category)

# -------------------------
# Latest Week Ranking
# -------------------------
latest_date = df["date"].max()
latest_df = df[df["date"] == latest_date]

top10 = latest_df.sort_values("predicted_prob", ascending=False).head(10)

print("\nLatest Date:", latest_date)
print("\nTop 10 High-Risk Districts:")
print(top10[["state", "district", "predicted_prob", "risk_tier"]])

# Save Top 50
top50 = latest_df.sort_values("predicted_prob", ascending=False).head(50)
top50.to_csv(OUTPUT_DIR / "weekly_top50_report.csv", index=False)

print("\n[Dashboard] Top 50 report saved.")

# -------------------------
# Trend Plots for Top 10
# -------------------------
print("\n[Dashboard] Generating trend plots...")

for district in top10["district"].unique():
    district_data = df[df["district"] == district].sort_values("date")

    plt.figure()
    plt.plot(district_data["date"], district_data["weekly_cases"])
    plt.title(f"{district} - Weekly Cases Trend")
    plt.xlabel("Date")
    plt.ylabel("Weekly Cases")
    plt.xticks(rotation=45)
    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / f"{district}_trend.png")
    plt.close()

print("[Dashboard] Trend plots saved in analysis_outputs/")
print("\n✅ Government Early Warning Dashboard Ready.")