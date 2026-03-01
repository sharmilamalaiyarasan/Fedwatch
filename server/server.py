"""
server.py
Flower federated learning server for FedWatch.
Uses FedAvg strategy, runs 3 rounds, console output only.
"""

import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import flwr as fl
from flwr.server.strategy import FedAvg
from models.lstm_model import LSTMModel

import torch
from collections import OrderedDict
import numpy as np

# ──────────────────────────────────────────────
# Configuration
# ──────────────────────────────────────────────

NUM_ROUNDS = 5
# 8 base features + 4 one-hot season = 12
FEATURE_DIM = 12
HIDDEN_SIZE = 32
MIN_CLIENTS = 2  # minimum clients to start a round


# ──────────────────────────────────────────────
# Helper: initial model parameters
# ──────────────────────────────────────────────

def get_initial_parameters():
    """Create a fresh LSTM model and return its weights as Parameters."""
    model = LSTMModel(feature_dim=FEATURE_DIM, hidden_size=HIDDEN_SIZE)
    ndarrays = [val.cpu().numpy() for val in model.state_dict().values()]
    return fl.common.ndarrays_to_parameters(ndarrays)


# ──────────────────────────────────────────────
# Callbacks for per-round logging
# ──────────────────────────────────────────────

def fit_config(server_round: int):
    """Send round number to clients."""
    return {"round": server_round}


def evaluate_aggregated(metrics):
    """
    metrics: List of (num_examples, metrics_dict)
    """

    if not metrics:
        return {}

    total_examples = sum(num_examples for num_examples, _ in metrics)

    weighted_loss = sum(
        num_examples * m.get("val_loss", 0.0)
        for num_examples, m in metrics
    ) / max(total_examples, 1)

    print(f"\n{'='*50}")
    print(f"  Aggregated VAL Loss: {weighted_loss:.6f}")
    print(f"  Total samples evaluated: {total_examples}")
    print(f"{'='*50}\n")

    return {"val_loss": weighted_loss}


# ──────────────────────────────────────────────
# Entry point
# ──────────────────────────────────────────────

if __name__ == "__main__":
    print("[Server] Initializing FedWatch federated server ...")
    print(f"[Server] Feature dim: {FEATURE_DIM}, "
          f"Hidden size: {HIDDEN_SIZE}, "
          f"Rounds: {NUM_ROUNDS}")

    strategy = FedAvg(
        min_fit_clients=MIN_CLIENTS,
        min_evaluate_clients=MIN_CLIENTS,
        min_available_clients=MIN_CLIENTS,
        initial_parameters=get_initial_parameters(),
        on_fit_config_fn=fit_config,
        evaluate_metrics_aggregation_fn=evaluate_aggregated,
    )

    fl.server.start_server(
        server_address="0.0.0.0:8080",
        config=fl.server.ServerConfig(num_rounds=NUM_ROUNDS),
        strategy=strategy,
    )

    print("\n[Server] Federated training complete.")

# Save final global model
print("[Server] Saving final global model...")

# Create model
model = LSTMModel(feature_dim=FEATURE_DIM, hidden_size=HIDDEN_SIZE)

# Get final aggregated parameters
final_parameters = strategy.initial_parameters  # fallback

# Flower stores final parameters in history object
# So instead we grab them from strategy

params = strategy._parameters  # current global parameters

ndarrays = fl.common.parameters_to_ndarrays(params)

state_dict = OrderedDict({
    k: torch.tensor(v)
    for k, v in zip(model.state_dict().keys(), ndarrays)
})

model.load_state_dict(state_dict)

save_path = os.path.join(PROJECT_ROOT, "models", "global_lstm.pth")
torch.save(model.state_dict(), save_path)

print(f"[Server] Model saved to {save_path}")
