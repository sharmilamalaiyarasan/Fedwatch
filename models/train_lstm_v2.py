import os
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import joblib


# ==========================================
# CONFIG
# ==========================================
SEQ_LEN = 8
BATCH_SIZE = 256
EPOCHS = 10
LEARNING_RATE = 0.001
HIDDEN_SIZE = 64

DATA_PATH = "data/disease_data_future.csv"
MODEL_PATH = "models/lstm_v3_model.pt"
SCALER_PATH = "models/lstm_v3_scaler.pkl"


# ==========================================
# LOAD DATA
# ==========================================
print("[LSTM V3] Loading dataset...")
df = pd.read_csv(DATA_PATH)

feature_cols = [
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

target_col = "future_outbreak_4w"

df = df.dropna(subset=feature_cols + [target_col])
df = df.sort_values(["district", "date"])


# ==========================================
# SCALE FEATURES
# ==========================================
scaler = StandardScaler()
df[feature_cols] = scaler.fit_transform(df[feature_cols])
joblib.dump(scaler, SCALER_PATH)


# ==========================================
# CREATE SEQUENCES
# ==========================================
print("[LSTM V3] Creating sequences...")

X_sequences = []
y_labels = []

for district, group in df.groupby("district"):
    group = group.reset_index(drop=True)
    features = group[feature_cols].values
    targets = group[target_col].values

    for i in range(len(group) - SEQ_LEN):
        X_sequences.append(features[i:i+SEQ_LEN])
        y_labels.append(targets[i+SEQ_LEN])

X_sequences = np.array(X_sequences)
y_labels = np.array(y_labels)

print("[LSTM V3] Total sequences:", len(X_sequences))
print("[LSTM V3] Total positives:", int(y_labels.sum()))


# ==========================================
# TRAIN / TEST SPLIT
# ==========================================
X_train, X_test, y_train, y_test = train_test_split(
    X_sequences,
    y_labels,
    test_size=0.2,
    stratify=y_labels,
    random_state=42
)

X_train = torch.tensor(X_train, dtype=torch.float32)
y_train = torch.tensor(y_train, dtype=torch.float32)

X_test = torch.tensor(X_test, dtype=torch.float32)
y_test = torch.tensor(y_test, dtype=torch.float32)

train_loader = DataLoader(
    TensorDataset(X_train, y_train),
    batch_size=BATCH_SIZE,
    shuffle=True
)

test_loader = DataLoader(
    TensorDataset(X_test, y_test),
    batch_size=BATCH_SIZE,
    shuffle=False
)


# ==========================================
# MODEL DEFINITION
# ==========================================
class LSTMModel(nn.Module):
    def __init__(self, input_size, hidden_size):
        super().__init__()
        self.lstm = nn.LSTM(input_size, hidden_size, batch_first=True)
        self.fc = nn.Linear(hidden_size, 1)

    def forward(self, x):
        out, _ = self.lstm(x)
        out = out[:, -1, :]
        return self.fc(out)  # logits


model = LSTMModel(len(feature_cols), HIDDEN_SIZE)


# ==========================================
# HANDLE IMBALANCE
# ==========================================
pos_weight = (len(y_train) - y_train.sum()) / y_train.sum()
pos_weight = pos_weight.clone().detach()

criterion = nn.BCEWithLogitsLoss(pos_weight=pos_weight)
optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)


# ==========================================
# TRAINING LOOP
# ==========================================
print("[LSTM V3] Training...")

for epoch in range(EPOCHS):
    model.train()
    total_loss = 0

    for xb, yb in train_loader:
        optimizer.zero_grad()
        outputs = model(xb).squeeze()
        loss = criterion(outputs, yb)
        loss.backward()
        optimizer.step()
        total_loss += loss.item()

    print(f"Epoch {epoch+1}/{EPOCHS}, Loss: {total_loss:.4f}")


# ==========================================
# EVALUATION
# ==========================================
print("\n[LSTM V3] Evaluating...")

model.eval()
all_probs = []
all_true = []

with torch.no_grad():
    for xb, yb in test_loader:
        outputs = model(xb).squeeze()
        probs = torch.sigmoid(outputs)
        all_probs.extend(probs.numpy())
        all_true.extend(yb.numpy())

auc = roc_auc_score(all_true, all_probs)
print(f"[LSTM V3] ROC AUC: {auc:.4f}")


# ==========================================
# PRECISION@K + LIFT
# ==========================================
results_df = pd.DataFrame({
    "prob": all_probs,
    "true": all_true
})

results_df = results_df.sort_values("prob", ascending=False).reset_index(drop=True)

total_test_outbreaks = int(sum(all_true))
total_test_rows = len(results_df)
random_rate = total_test_outbreaks / total_test_rows

print("\n[LSTM V3] Precision@K Evaluation:")

for k in [50, 100, 250, 500, 1000]:
    if k > total_test_rows:
        continue

    top_k = results_df.head(k)
    true_in_top_k = int(top_k["true"].sum())

    precision = true_in_top_k / k
    recall = true_in_top_k / total_test_outbreaks if total_test_outbreaks > 0 else 0
    lift = true_in_top_k / (k * random_rate) if random_rate > 0 else 0

    print(f"\nTop {k}:")
    print(f"  True Outbreaks = {true_in_top_k}")
    print(f"  Precision@{k} = {precision:.4f}")
    print(f"  Recall@{k} = {recall:.4f}")
    print(f"  Lift = {lift:.2f}x")


# ==========================================
# SAVE MODEL
# ==========================================
torch.save(model.state_dict(), MODEL_PATH)

print("\n[LSTM V3] Model + scaler saved successfully.")