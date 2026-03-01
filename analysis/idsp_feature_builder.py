import pandas as pd

INPUT_FILE = "data/live_idsp_dataset.csv"
OUTPUT_FILE = "data/live_idsp_timeseries.csv"

def main():
    df = pd.read_csv(INPUT_FILE)
    df["date"] = pd.to_datetime(df["date"])

    # Aggregate by district + disease + date
    ts = (
        df.groupby(["date", "state", "district", "disease"])["weekly_cases"]
        .sum()
        .reset_index()
        .sort_values("date")
    )

    ts.to_csv(OUTPUT_FILE, index=False)

    print("✅ Time series dataset ready")
    print(ts.head())

if __name__ == "__main__":
    main()