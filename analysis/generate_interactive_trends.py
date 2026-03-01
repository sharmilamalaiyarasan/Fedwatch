# analysis/generate_trend_png.py

import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.append(str(BASE_DIR))

import pandas as pd
import plotly.graph_objects as go
from api.prediction_service import predictor

LIVE_DATA_PATH = BASE_DIR / "data" / "live_idsp_timeseries.csv"
OUTPUT_DIR = BASE_DIR / "analysis_outputs" / "trend_png"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

TOP_N = 5


def build_rolling(df):
    df = df.sort_values("date")
    df["rolling_4wk_avg"] = df["weekly_cases"].rolling(4).mean()
    df["growth"] = df["weekly_cases"].pct_change().fillna(0)
    return df


def main():
    print("📊 Generating PNG trend plots...")

    ranking_df = predictor.predict_all_live()
    ranking_df = ranking_df.sort_values(
        "predicted_outbreak_probability",
        ascending=False
    ).head(TOP_N)

    live_df = pd.read_csv(LIVE_DATA_PATH)
    live_df["date"] = pd.to_datetime(live_df["date"])

    for _, row in ranking_df.iterrows():

        state = row["state"]
        district = row["district"]
        disease = row["disease"]
        prob = row["predicted_outbreak_probability"]

        df = live_df[
            (live_df["state"] == state) &
            (live_df["district"] == district) &
            (live_df["disease"] == disease)
        ].copy()

        if df.empty:
            continue

        df = build_rolling(df)

        # Risk color
        if prob >= 0.40:
            title_color = "red"
        elif prob >= 0.20:
            title_color = "orange"
        else:
            title_color = "green"

        spikes = df[df["growth"] > 0.5]

        fig = go.Figure()

        # Weekly cases (filled)
        fig.add_trace(go.Scatter(
            x=df["date"],
            y=df["weekly_cases"],
            mode="lines+markers",
            name="Weekly Cases",
            fill="tozeroy",
            line=dict(width=3, color="royalblue")
        ))

        # Rolling average
        fig.add_trace(go.Scatter(
            x=df["date"],
            y=df["rolling_4wk_avg"],
            mode="lines",
            name="4-Week Rolling Avg",
            line=dict(width=3, dash="dash", color="orange")
        ))

        # Spike markers
        fig.add_trace(go.Scatter(
            x=spikes["date"],
            y=spikes["weekly_cases"],
            mode="markers",
            name="Spike",
            marker=dict(size=10, color="red", symbol="circle")
        ))

        # Layout styling
        fig.update_layout(
            title=f"<span style='color:{title_color}'>{district}, {state} - {disease}</span><br>Risk Probability: {prob:.2f}",
            xaxis_title="Date",
            yaxis_title="Weekly Cases",
            template="plotly_white",
            title_font_size=22,
            width=1000,
            height=600,
            legend=dict(orientation="h", y=-0.2)
        )

        filename = f"{district}_{disease}.png".replace(" ", "_")
        fig.write_image(OUTPUT_DIR / filename, scale=3)

        print(f"✅ Saved: {filename}")

    print("\n🎉 PNG trend plots generated successfully!")


if __name__ == "__main__":
    main()