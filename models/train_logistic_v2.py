import os
import joblib
import pandas as pd
import numpy as np

from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split


# -----------------------------
# Paths
# -----------------------------
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA_PATH = os.path.join(PROJECT_ROOT, "data", "disease_data_future.csv")

MODEL_PATH = os.path.join(PROJECT_ROOT, "models", "logistic_v2_model.pkl")
SCALER_PATH = os.path.join(PROJECT_ROOT, "models", "logistic_v2_scaler.pkl")


# -----------------------------
# Load Dataset
# -----------------------------
print("[Training V2] Loading dataset...")
df = pd.read_csv(DATA_PATH)

target_col = "future_outbreak_4w"


# -----------------------------
# Feature Columns (Use Existing Engineered Features)
# -----------------------------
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

# Keep only available columns
feature_cols = [col for col in feature_cols if col in df.columns]

df = df.dropna(subset=feature_cols + [target_col])

X = df[feature_cols]
y = df[target_col]

print("[Training V2] Total rows:", len(df))
print("[Training V2] Total outbreaks:", int(y.sum()))


# -----------------------------
# Stratified Split
# -----------------------------
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    stratify=y,
    random_state=42
)


# -----------------------------
# Scale Features
# -----------------------------
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)


# -----------------------------
# Train Logistic Regression
# -----------------------------
model = LogisticRegression(
    class_weight="balanced",
    max_iter=2000,
    random_state=42
)

model.fit(X_train_scaled, y_train)


# -----------------------------
# Evaluate ROC AUC
# -----------------------------
y_probs = model.predict_proba(X_test_scaled)[:, 1]
auc = roc_auc_score(y_test, y_probs)

print(f"\n[Training V2] ROC AUC: {auc:.4f}")


# -----------------------------
# Precision@K Evaluation
# -----------------------------
print("\nPrecision@K Evaluation (Ranking Based):")

results_df = pd.DataFrame({
    "prob": y_probs,
    "true": y_test.values
})

results_df = results_df.sort_values("prob", ascending=False).reset_index(drop=True)

total_test_outbreaks = int(y_test.sum())
total_test_rows = len(results_df)

print("Total true outbreaks in test set:", total_test_outbreaks)

random_rate = total_test_outbreaks / total_test_rows
print("Random baseline positive rate:", round(random_rate, 6))

top_k_values = [50, 100, 250, 500, 1000]

for k in top_k_values:
    if k > total_test_rows:
        continue

    top_k = results_df.head(k)
    true_in_top_k = int(top_k["true"].sum())

    precision_at_k = true_in_top_k / k
    recall_at_k = true_in_top_k / total_test_outbreaks if total_test_outbreaks > 0 else 0

    expected_random = k * random_rate
    lift = (true_in_top_k / expected_random) if expected_random > 0 else 0

    print(f"\nTop {k}:")
    print(f"  True Outbreaks Found = {true_in_top_k}")
    print(f"  Precision@{k} = {precision_at_k:.4f}")
    print(f"  Recall@{k} = {recall_at_k:.4f}")
    print(f"  Lift over random = {lift:.2f}x")


# -----------------------------
# Save Model
# -----------------------------
joblib.dump(model, MODEL_PATH)
joblib.dump(scaler, SCALER_PATH)

print("\n[Training V2] Model + scaler saved successfully.")
