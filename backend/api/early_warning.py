"""
early_warning.py
Generates early-warning timeline plots for predefined outbreak scenarios
using the trained global LSTM model.

Usage:
    python api/early_warning.py
"""

import sys
import os

# Project root on sys.path
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, PROJECT_ROOT)

os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset
from sklearn.preprocessing import MinMaxScaler
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.dates as mdates

from models.lstm_model import LSTMModel

# ──────────────────────────────────────────────
# Constants (must match client.py exactly)
# ──────────────────────────────────────────────

SEQ_LEN = 8
FEATURE_DIM = 12
HIDDEN_SIZE = 32

FEATURE_COLS = [
    "cases_per_100k",
    "weekly_growth_rate",
    "seasonal_baseline_deviation",
    "lag_1wk_cases",
    "lag_2wk_cases",
    "temperature",
    "humidity",
    "is_monsoon",
]

SEASON_CATEGORIES = ["Winter", "Summer", "Monsoon", "Post-Monsoon"]

MODEL_PATH = os.path.join(PROJECT_ROOT, "models", "global_lstm.pth")
DATA_PATH = os.path.join(PROJECT_ROOT, "data", "disease_data_enriched.csv")
PLOT_DIR = os.path.join(PROJECT_ROOT, "api", "plots")

# ──────────────────────────────────────────────
# Predefined Scenarios
# ──────────────────────────────────────────────

SCENARIOS = [
    {
        "label": "Early Warning Signal -- Idukki (Kerala) Influenza",
        "state": "Kerala",
        "district": "Idukki",
        "disease": "influenza",
        "start": "2021-09-01",
        "end": "2022-03-31",
        "filename": "early_warning_idukki_influenza.png",
    },
    {
        "label": "Early Warning Signal -- Coimbatore (Tamil Nadu) Dengue",
        "state": "Tamil Nadu",
        "district": "Coimbatore",
        "disease": "dengue",
        "start": "2022-04-01",
        "end": "2022-10-31",
        "filename": "early_warning_coimbatore_dengue.png",
    },
]


# ──────────────────────────────────────────────
# Part A: Load or Train Global Model
# ──────────────────────────────────────────────

def _quick_train_global(df_full: pd.DataFrame, epochs: int = 50):
    """
    Quick standalone training on the full enriched dataset to produce
    meaningful model weights when no saved model exists.
    This simulates the global model obtained after federated training.
    """
    print("[Model] No saved model found. Running quick standalone training ...")

    # One-hot encode season
    for cat in SEASON_CATEGORIES:
        df_full[f"season_{cat}"] = (df_full["season"] == cat).astype(float)
    season_cols = [f"season_{cat}" for cat in SEASON_CATEGORIES]
    all_features = FEATURE_COLS + season_cols

    # Normalise target components
    scaler_g = MinMaxScaler()
    scaler_d = MinMaxScaler()
    df_full["norm_growth"] = scaler_g.fit_transform(df_full[["weekly_growth_rate"]])
    df_full["norm_dev"] = scaler_d.fit_transform(df_full[["seasonal_baseline_deviation"]])
    raw = (
        0.4 * df_full["norm_growth"].values
        + 0.4 * df_full["norm_dev"].values
        + 0.2 * df_full["is_monsoon"].values
    )
    df_full["risk_score"] = np.clip(raw, 0.0, 1.0)

    # Build sliding windows
    df_full.sort_values(["state", "district", "disease", "date"], inplace=True)
    X_seq, y_seq = [], []
    for _, grp in df_full.groupby(["district", "disease"]):
        grp = grp.sort_values("date").reset_index(drop=True)
        feats = grp[all_features].values.astype(np.float32)
        tgts = grp["risk_score"].values.astype(np.float32)
        for t in range(SEQ_LEN, len(grp)):
            X_seq.append(feats[t - SEQ_LEN : t])
            y_seq.append(tgts[t])

    X = np.nan_to_num(np.array(X_seq, dtype=np.float32))
    y = np.nan_to_num(np.array(y_seq, dtype=np.float32))

    X_t = torch.from_numpy(X)
    y_t = torch.from_numpy(y).unsqueeze(1)

    model = LSTMModel(feature_dim=FEATURE_DIM, hidden_size=HIDDEN_SIZE)
    optimizer = torch.optim.Adam(model.parameters(), lr=5e-4)
    criterion = nn.MSELoss()

    dataset = TensorDataset(X_t, y_t)
    loader = DataLoader(dataset, batch_size=32, shuffle=True)

    for epoch in range(1, epochs + 1):
        total_loss, n = 0.0, 0
        model.train()
        for xb, yb in loader:
            optimizer.zero_grad()
            loss = criterion(model(xb), yb)
            loss.backward()
            optimizer.step()
            total_loss += loss.item()
            n += 1
        print(f"   Epoch {epoch}/{epochs}  loss={total_loss / max(n, 1):.6f}")

    # Save for future runs
    torch.save(model.state_dict(), MODEL_PATH)
    print(f"[Model] Saved to {MODEL_PATH}")
    return model


def load_global_model(df_full: pd.DataFrame) -> LSTMModel:
    """Load the trained global LSTM model (or train one if none exists)."""
    model = LSTMModel(feature_dim=FEATURE_DIM, hidden_size=HIDDEN_SIZE)

    if os.path.exists(MODEL_PATH):
        print(f"[Model] Loading saved model from {MODEL_PATH}")
        model.load_state_dict(torch.load(MODEL_PATH, weights_only=True))
    else:
        model = _quick_train_global(df_full.copy())

    model.eval()
    print("[Model] Set to evaluation mode, gradients disabled.\n")
    return model


# ──────────────────────────────────────────────
# Part B-C: Generate Risk Scores for a Scenario
# ──────────────────────────────────────────────

def predict_scenario(model: LSTMModel, df_full: pd.DataFrame,
                     scenario: dict) -> pd.DataFrame:
    """
    Filter data for the scenario, build sliding windows,
    and predict risk scores with the global model.
    Also computes the formula-derived target risk for comparison.
    """
    df = df_full.copy()
    df["date"] = pd.to_datetime(df["date"])

    # Filter to exact state / district / disease
    mask = (
        (df["state"] == scenario["state"]) &
        (df["district"] == scenario["district"]) &
        (df["disease"] == scenario["disease"])
    )
    df_scenario = df[mask].sort_values("date").reset_index(drop=True)

    if len(df_scenario) == 0:
        print(f"  [WARN] No data found for {scenario['label']}")
        return pd.DataFrame()

    # Compute formula-derived target risk per row
    scaler_g = MinMaxScaler()
    scaler_d = MinMaxScaler()
    df_scenario["norm_growth"] = scaler_g.fit_transform(
        df_scenario[["weekly_growth_rate"]]
    )
    df_scenario["norm_dev"] = scaler_d.fit_transform(
        df_scenario[["seasonal_baseline_deviation"]]
    )
    raw_target = (
        0.4 * df_scenario["norm_growth"].values
        + 0.4 * df_scenario["norm_dev"].values
        + 0.2 * df_scenario["is_monsoon"].values
    )
    df_scenario["target_risk"] = np.clip(raw_target, 0.0, 1.0)

    # One-hot encode season
    for cat in SEASON_CATEGORIES:
        df_scenario[f"season_{cat}"] = (df_scenario["season"] == cat).astype(float)
    season_cols = [f"season_{cat}" for cat in SEASON_CATEGORIES]
    all_features = FEATURE_COLS + season_cols

    features = df_scenario[all_features].values.astype(np.float32)
    features = np.nan_to_num(features, nan=0.0, posinf=0.0, neginf=0.0)

    dates = df_scenario["date"].values
    outbreak = df_scenario["outbreak_flag"].values
    target_risk = df_scenario["target_risk"].values

    # Sliding-window predictions
    results = []
    with torch.no_grad():
        for t in range(SEQ_LEN, len(df_scenario)):
            x_window = features[t - SEQ_LEN : t]  # (8, 12)
            x_tensor = torch.from_numpy(x_window).unsqueeze(0)  # (1, 8, 12)
            risk = model(x_tensor).item()
            results.append({
                "date": pd.Timestamp(dates[t]),
                "risk_score": risk,
                "target_risk": float(target_risk[t]),
                "outbreak_flag": int(outbreak[t]),
            })

    result_df = pd.DataFrame(results)

    # Clip to the time window of interest
    start = pd.Timestamp(scenario["start"])
    end = pd.Timestamp(scenario["end"])
    result_df = result_df[
        (result_df["date"] >= start) & (result_df["date"] <= end)
    ].reset_index(drop=True)

    return result_df


# ──────────────────────────────────────────────
# Part D: Plot Early-Warning Timeline
# ──────────────────────────────────────────────

def plot_timeline(result_df: pd.DataFrame, scenario: dict):
    """Create one early-warning line plot per scenario."""
    os.makedirs(PLOT_DIR, exist_ok=True)

    fig, ax = plt.subplots(figsize=(12, 5))

    # Shade outbreak periods (outbreak_flag == 1) in red
    outbreak_dates = result_df[result_df["outbreak_flag"] == 1]["date"]
    for d in outbreak_dates:
        ax.axvline(x=d, color="red", alpha=0.25, linewidth=6)

    # Plot formula-derived target risk (data signal)
    ax.plot(
        result_df["date"],
        result_df["target_risk"],
        color="#2ca02c",
        linewidth=2,
        marker="s",
        markersize=4,
        label="Data-Derived Risk",
    )

    # Plot LSTM model prediction
    ax.plot(
        result_df["date"],
        result_df["risk_score"],
        color="#1f77b4",
        linewidth=2,
        marker="o",
        markersize=4,
        label="LSTM Predicted Risk",
    )

    # Threshold line
    ax.axhline(y=0.6, color="orange", linestyle="--", linewidth=1.2,
               label="Risk Threshold (0.6)")

    # Formatting
    ax.set_title(scenario["label"], fontsize=14, fontweight="bold")
    ax.set_xlabel("Date (weekly)", fontsize=11)
    ax.set_ylabel("Risk Score (0-1)", fontsize=11)
    ax.set_ylim(-0.05, 1.05)
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y-%m-%d"))
    ax.xaxis.set_major_locator(mdates.WeekdayLocator(interval=2))
    plt.xticks(rotation=45, ha="right")

    # Legend with outbreak entry
    from matplotlib.patches import Patch
    handles, labels = ax.get_legend_handles_labels()
    handles.append(Patch(facecolor="red", alpha=0.25, label="Outbreak Period"))
    ax.legend(handles=handles, loc="upper left")

    plt.tight_layout()
    save_path = os.path.join(PLOT_DIR, scenario["filename"])
    plt.savefig(save_path, dpi=150)
    plt.close()
    print(f"  [Plot] Saved -> {save_path}")


# ──────────────────────────────────────────────
# Part E: Compute Early-Warning Lead Time
# ──────────────────────────────────────────────

def compute_lead_time(result_df: pd.DataFrame, scenario: dict):
    """Print first risk > 0.6, first outbreak, and lead time in weeks."""
    print(f"\n  --- Lead Time Analysis: {scenario['label']} ---")

    # First week with data-derived risk > 0.6
    high_risk = result_df[result_df["target_risk"] > 0.6]
    if len(high_risk) > 0:
        first_risk_date = high_risk.iloc[0]["date"]
        print(f"  Risk > 0.6 on      : {first_risk_date.strftime('%Y-%m-%d')}")
    else:
        first_risk_date = None
        print("  Risk > 0.6 on      : Not reached in this window")

    # First week with outbreak_flag == 1
    outbreaks = result_df[result_df["outbreak_flag"] == 1]
    if len(outbreaks) > 0:
        first_outbreak_date = outbreaks.iloc[0]["date"]
        print(f"  Outbreak starts    : {first_outbreak_date.strftime('%Y-%m-%d')}")
    else:
        first_outbreak_date = None
        print("  Outbreak starts    : No outbreak in this window")

    # Lead time
    if first_risk_date is not None and first_outbreak_date is not None:
        delta_days = (first_outbreak_date - first_risk_date).days
        lead_weeks = max(delta_days // 7, 0)
        if delta_days > 0:
            print(f"  Early warning lead : {lead_weeks} weeks ({delta_days} days)")
        elif delta_days == 0:
            print("  Early warning lead : 0 weeks (same week)")
        else:
            print(f"  Early warning lead : Risk flagged {abs(lead_weeks)} weeks AFTER outbreak")
    else:
        print("  Early warning lead : N/A (insufficient data)")


# ──────────────────────────────────────────────
# Main
# ──────────────────────────────────────────────

if __name__ == "__main__":
    print("=" * 60)
    print("  FedWatch Early-Warning Analysis")
    print("=" * 60)

    # Load full enriched dataset
    print(f"\n[Data] Loading {DATA_PATH}")
    df_full = pd.read_csv(DATA_PATH)
    df_full["date"] = pd.to_datetime(df_full["date"])
    print(f"[Data] Shape: {df_full.shape}")

    # Part A: Load model
    model = load_global_model(df_full)

    # Parts B-E: Process each scenario
    for i, scenario in enumerate(SCENARIOS, 1):
        print(f"\n{'='*60}")
        print(f"  Scenario {i}: {scenario['label']}")
        print(f"{'='*60}")

        result_df = predict_scenario(model, df_full, scenario)

        if result_df.empty:
            print("  Skipping (no data).")
            continue

        print(f"  Predictions: {len(result_df)} weeks")
        print(f"  Risk range : {result_df['risk_score'].min():.4f} - "
              f"{result_df['risk_score'].max():.4f}")
        print(f"  Outbreak weeks: {result_df['outbreak_flag'].sum()}")

        # Part D: Plot
        plot_timeline(result_df, scenario)

        # Part E: Lead time
        compute_lead_time(result_df, scenario)

    print(f"\n{'='*60}")
    print("  Analysis complete. Plots saved in api/plots/")
    print(f"{'='*60}")
