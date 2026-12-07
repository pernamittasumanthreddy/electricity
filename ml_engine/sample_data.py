from __future__ import annotations

from datetime import datetime, timedelta
from pathlib import Path

import numpy as np
import pandas as pd


def generate_sample_energy_dataset(
    output_path: Path | None = None,
    days: int = 90,
    seed: int = 42,
) -> pd.DataFrame:
    """
    Generate a realistic multi-meter hourly smart-grid electricity dataset (90 days)
    with diurnal curves, HVAC temperature coupling, weekday/weekend profiles,
    and realistic injected anomalies for training and demonstration.
    """
    rng = np.random.default_rng(seed)
    end_dt = datetime.now().replace(minute=0, second=0, microsecond=0)
    start_dt = end_dt - timedelta(days=days)
    timestamps = pd.date_range(start=start_dt, end=end_dt, freq="h")[:-1]

    meters = [
        {"meter_id": "MTR-HQ-01", "base": 42.0, "amp": 38.0, "weekend_scale": 0.68},
        {"meter_id": "MTR-LAB-02", "base": 28.0, "amp": 24.0, "weekend_scale": 0.85},
    ]

    frames = []
    for meter in meters:
        n = len(timestamps)
        hours = timestamps.hour.to_numpy(dtype=float)
        doy = timestamps.dayofyear.to_numpy(dtype=float)
        dow = timestamps.dayofweek.to_numpy(dtype=int)
        is_weekend = (dow >= 5).astype(float)

        # Realistic diurnal temperature (C) and humidity (%)
        temp = (
            21.0
            + 5.5 * np.sin(2 * np.pi * (hours - 9) / 24.0)
            + 3.0 * np.sin(2 * np.pi * doy / 365.0)
            + rng.normal(0, 1.1, size=n)
        )
        humidity = np.clip(
            58.0 - 12.0 * np.sin(2 * np.pi * (hours - 9) / 24.0) + rng.normal(0, 3.5, size=n),
            22.0,
            92.0,
        )

        # Commercial + facility load curve: morning ramp (8-12), afternoon cooling peak (13-17), evening residential/grid peak (18-21)
        diurnal = (
            0.55 * np.exp(-((hours - 10.5) ** 2) / 10.0)
            + 0.85 * np.exp(-((hours - 15.5) ** 2) / 14.0)
            + 0.72 * np.exp(-((hours - 19.5) ** 2) / 6.5)
        )
        weekend_factor = np.where(is_weekend == 1.0, meter["weekend_scale"], 1.0)
        hvac_load = 0.28 * np.maximum(temp - 21.0, 0.0) ** 1.35 + 0.15 * np.maximum(16.0 - temp, 0.0)

        noise = rng.normal(0, 2.4, size=n)
        kwh = (meter["base"] + meter["amp"] * diurnal * weekend_factor + hvac_load + noise)
        kwh = np.maximum(8.0, kwh)

        # Inject a handful of genuine anomalous events (night surges & sudden drops)
        if meter["meter_id"] == "MTR-HQ-01" and n > 400:
            # Nighttime surge
            night_indices = np.where((hours == 2) & (dow == 2))[0]
            if len(night_indices) >= 2:
                kwh[night_indices[-1]] *= 2.45
                kwh[night_indices[-2]] *= 2.15
            # Daytime HVAC chiller malfunction spike
            day_indices = np.where((hours == 14) & (dow == 3))[0]
            if len(day_indices) >= 1:
                kwh[day_indices[-1]] *= 1.85
            # Sudden brief outage drop
            if len(day_indices) >= 3:
                kwh[day_indices[-3]] *= 0.22

        frame = pd.DataFrame(
            {
                "timestamp": timestamps.strftime("%Y-%m-%d %H:%M:%S"),
                "meter_id": meter["meter_id"],
                "consumption_kwh": np.round(kwh, 3),
                "temperature": np.round(temp, 2),
                "humidity": np.round(humidity, 2),
                "day_of_week": dow,
                "is_weekend": is_weekend.astype(int),
            }
        )
        frames.append(frame)

    full_df = pd.concat(frames, ignore_index=True)
    if output_path is not None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        full_df.to_csv(output_path, index=False)
    return full_df


if __name__ == "__main__":
    target = Path(__file__).resolve().parents[1] / "data" / "sample_energy_consumption.csv"
    df = generate_sample_energy_dataset(target)
    print(f"Generated {len(df)} rows at {target}")
