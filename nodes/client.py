"""
client.py
Federated learning client for FedWatch.
Each client represents one state and trains an LSTM locally
on its own disease surveillance data.
"""

import sys
import os

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset
from sklearn.preprocessing import MinMaxScaler

# Allow imports from project root
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from models.lstm_model import LSTMModel

import flwr as fl
from collections import OrderedDict


# ──────────────────────────────────────────────
# Configuration
# ──────────────────────────────────────────────

SEQ_LEN = 8  # sliding window length (weeks)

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


# ──────────────────────────────────────────────
# Data loading & preprocessing
# ──────────────────────────────────────────────

def load_and_prepare(csv_path: str):
    """
    Load a state CSV, build sliding-window sequences,
    and return (X_tensor, y_tensor, dates, feature_dim).
    """

    df = pd.read_csv(csv_path)
    df["date"] = pd.to_datetime(df["date"])
    df.sort_values(by=["district", "disease", "date"], inplace=True)
    df.reset_index(drop=True, inplace=True)

    # One-hot encode season
    for cat in SEASON_CATEGORIES:
        df[f"season_{cat}"] = (df["season"] == cat).astype(float)

    season_cols = [f"season_{cat}" for cat in SEASON_CATEGORIES]
    all_feature_cols = FEATURE_COLS + season_cols
    feature_dim = len(all_feature_cols)

    # --- Normalize components (NOTE: fits on full data; acceptable for demo) ---
    scaler_growth = MinMaxScaler()
    scaler_deviation = MinMaxScaler()

    df["norm_growth"] = scaler_growth.fit_transform(
        df[["weekly_growth_rate"]]
    )
    df["norm_deviation"] = scaler_deviation.fit_transform(
        df[["seasonal_baseline_deviation"]]
    )

    # Proxy risk score
    raw = (
        0.4 * df["norm_growth"].values
        + 0.4 * df["norm_deviation"].values
        + 0.2 * df["is_monsoon"].values
    )

    df["risk_score"] = np.clip(raw, 0.0, 1.0)

    # --- Build sliding-window sequences ---
    X_sequences = []
    y_targets = []
    dates = []

    for (_district, _disease), group in df.groupby(["district", "disease"]):
        group = group.sort_values("date").reset_index(drop=True)

        features = group[all_feature_cols].values.astype(np.float32)
        targets = group["risk_score"].values.astype(np.float32)
        date_values = group["date"].values

        n = len(group)
        if n <= SEQ_LEN:
            continue

        for t in range(SEQ_LEN, n):
            X_sequences.append(features[t - SEQ_LEN : t])
            y_targets.append(targets[t])
            dates.append(date_values[t])

    X = np.array(X_sequences, dtype=np.float32)
    y = np.array(y_targets, dtype=np.float32)
    dates = np.array(dates)

    # Clean NaNs/Infs
    X = np.nan_to_num(X, nan=0.0, posinf=0.0, neginf=0.0)
    y = np.nan_to_num(y, nan=0.5, posinf=1.0, neginf=0.0)

    X_tensor = torch.from_numpy(X)
    y_tensor = torch.from_numpy(y).unsqueeze(1)

    return X_tensor, y_tensor, dates, feature_dim


# ──────────────────────────────────────────────
# Flower Client
# ──────────────────────────────────────────────

class FedWatchClient(fl.client.NumPyClient):

    def __init__(self, csv_path: str):

        print(f"[Client] Loading data from: {csv_path}")

        self.X, self.y, self.dates, self.feature_dim = load_and_prepare(csv_path)

        dates_pd = pd.to_datetime(self.dates)

        # Temporal split
        train_mask = dates_pd < "2023-01-01"
        val_mask   = (dates_pd >= "2023-01-01") & (dates_pd < "2024-01-01")
        test_mask  = dates_pd >= "2024-01-01"

        self.X_train = self.X[train_mask]
        self.y_train = self.y[train_mask]

        self.X_val = self.X[val_mask]
        self.y_val = self.y[val_mask]

        self.X_test = self.X[test_mask]
        self.y_test = self.y[test_mask]

        print(f"[Client] Train: {len(self.X_train)} | "
              f"Val: {len(self.X_val)} | "
              f"Test: {len(self.X_test)}")

        self.model = LSTMModel(feature_dim=self.feature_dim, hidden_size=32)
        self.criterion = nn.MSELoss()

    # ──────────────────────────────

    def get_parameters(self, config):
        return [val.cpu().numpy() for val in self.model.state_dict().values()]

    def set_parameters(self, parameters):
        params_dict = zip(self.model.state_dict().keys(), parameters)
        state_dict = OrderedDict(
            {k: torch.tensor(v) for k, v in params_dict}
        )
        self.model.load_state_dict(state_dict, strict=True)

    # ──────────────────────────────

    def fit(self, parameters, config):

        self.set_parameters(parameters)
        self.model.train()

        dataset = TensorDataset(self.X_train, self.y_train)
        loader = DataLoader(dataset, batch_size=32, shuffle=True)

        optimizer = torch.optim.Adam(self.model.parameters(), lr=1e-3)

        total_loss = 0.0
        n_batches = 0

        for _epoch in range(3):
            for X_batch, y_batch in loader:
                optimizer.zero_grad()
                preds = self.model(X_batch)
                loss = self.criterion(preds, y_batch)
                loss.backward()
                optimizer.step()

                total_loss += loss.item()
                n_batches += 1

        avg_loss = total_loss / max(n_batches, 1)
        print(f"[Client] Training loss: {avg_loss:.6f}")

        return self.get_parameters(config={}), len(self.X_train), {"train_loss": avg_loss}

    # ──────────────────────────────

    def evaluate(self, parameters, config):

        self.set_parameters(parameters)
        self.model.eval()

        with torch.no_grad():
            preds = self.model(self.X_val)
            loss = self.criterion(preds, self.y_val).item()

        return loss, len(self.X_val), {"val_loss": loss}

    # ──────────────────────────────

    def final_test(self):

        self.model.eval()

        with torch.no_grad():
            preds = self.model(self.X_test)
            test_loss = self.criterion(preds, self.y_test).item()

        print(f"[Client] FINAL TEST LOSS: {test_loss:.6f}")


# ──────────────────────────────────────────────
# Entry point
# ──────────────────────────────────────────────

if __name__ == "__main__":

    if len(sys.argv) < 2:
        print("Usage: python client.py <path_to_state_csv>")
        sys.exit(1)

    csv_path = sys.argv[1]
    client = FedWatchClient(csv_path)

    server_address = "127.0.0.1:8080"
    if len(sys.argv) >= 3:
        server_address = sys.argv[2]

    fl.client.start_numpy_client(
        server_address=server_address,
        client=client,
    )