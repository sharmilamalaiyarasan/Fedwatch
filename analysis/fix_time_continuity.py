# analysis/fix_time_continuity.py

import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
INPUT_PATH = BASE_DIR / "data" / "live_idsp_dataset.csv"
OUTPUT_PATH = BASE_DIR / "data" / "live_idsp_timeseries.csv"

print("🔄 Fixing time continuity...")

df = pd.read_csv(INPUT_PATH)
df["date"] = pd.to_datetime(df["date"])

# Get full weekly date range
min_date = df["date"].min()
max_date = df["date"].max()

all_weeks = pd.date_range(
    start=min_date,
    end=max_date,
    freq="W-MON"  # IDSP weeks are usually Monday-based
)

# Unique combinations
combinations = df[["state", "district", "disease"]].drop_duplicates()

expanded_rows = []

for _, row in combinations.iterrows():
    state = row["state"]
    district = row["district"]
    disease = row["disease"]

    temp = pd.DataFrame({
        "date": all_weeks
    })

    temp["state"] = state
    temp["district"] = district
    temp["disease"] = disease

    merged = temp.merge(
        df,
        on=["state", "district", "disease", "date"],
        how="left"
    )

    merged["weekly_cases"] = merged["weekly_cases"].fillna(0)
    merged["deaths"] = merged["deaths"].fillna(0)

    expanded_rows.append(merged)

final_df = pd.concat(expanded_rows, ignore_index=True)

final_df = final_df.sort_values(
    ["state", "district", "disease", "date"]
)

final_df.to_csv(OUTPUT_PATH, index=False)

print("✅ Continuity fixed successfully!")
print("Saved to:", OUTPUT_PATH)