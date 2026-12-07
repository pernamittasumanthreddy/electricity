from __future__ import annotations

from datetime import timedelta
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd


HORIZON_STEPS = {
    "24h": 24,
    "7d": 24 * 7,
    "30d": 24 * 30,
}


def load_model_artifact(artifact_path: str | Path) -> dict[str, Any]:
    path = Path(artifact_path)
    if not path.exists():
        raise FileNotFoundError(f"Trained model artifact not found at {path}")
    return joblib.load(path)


def _diurnal_weather_profile(history_df: pd.DataFrame) -> tuple[dict[int, float], dict[int, float]]:
    """Compute hourly mean temperature and humidity profiles from recent history safely."""
    work = history_df.copy()
    work["hour"] = pd.to_datetime(work["timestamp"]).dt.hour

    if "temperature" in work.columns:
        work["temperature"] = pd.to_numeric(work["temperature"], errors="coerce")
        raw_temp_mean = work["temperature"].mean()
        default_temp = float(raw_temp_mean) if pd.notna(raw_temp_mean) and np.isfinite(raw_temp_mean) else 22.0
        temp_by_hour = work.groupby("hour")["temperature"].mean().to_dict()
    else:
        default_temp = 22.0
        temp_by_hour = {}

    if "humidity" in work.columns:
        work["humidity"] = pd.to_numeric(work["humidity"], errors="coerce")
        raw_hum_mean = work["humidity"].mean()
        default_hum = float(raw_hum_mean) if pd.notna(raw_hum_mean) and np.isfinite(raw_hum_mean) else 50.0
        hum_by_hour = work.groupby("hour")["humidity"].mean().to_dict()
    else:
        default_hum = 50.0
        hum_by_hour = {}

    safe_temps = {
        h: float(temp_by_hour[h])
        if (h in temp_by_hour and pd.notna(temp_by_hour[h]) and np.isfinite(temp_by_hour[h]))
        else default_temp
        for h in range(24)
    }
    safe_hums = {
        h: float(hum_by_hour[h])
        if (h in hum_by_hour and pd.notna(hum_by_hour[h]) and np.isfinite(hum_by_hour[h]))
        else default_hum
        for h in range(24)
    }
    return safe_temps, safe_hums


def forecast_future_consumption(
    artifact_path: str | Path,
    history_df: pd.DataFrame,
    horizon: str = "24h",
    confidence_z: float = 1.96,
) -> list[dict[str, Any]]:
    """Recursively forecast hourly kWh using a trained Joblib model and real lag history."""
    if horizon not in HORIZON_STEPS:
        raise ValueError(f"Invalid horizon '{horizon}'. Choose from {list(HORIZON_STEPS)}.")

    steps = HORIZON_STEPS[horizon]
    payload = load_model_artifact(artifact_path)
    model = payload["model"]
    # Avoid joblib thread-pool dispatch overhead on 1-row recursive predictions
    if hasattr(model, "n_jobs"):
        model.n_jobs = 1
    if hasattr(model, "named_steps"):
        for step_obj in model.named_steps.values():
            if hasattr(step_obj, "n_jobs"):
                step_obj.n_jobs = 1
    feature_cols: list[str] = payload["feature_columns"]
    residual_std = float(payload.get("residual_std", 4.0))

    hist = history_df.sort_values("timestamp").copy()
    hist["consumption_kwh"] = pd.to_numeric(hist["consumption_kwh"], errors="coerce")
    hist["consumption_kwh"] = hist["consumption_kwh"].interpolate(method="linear", limit_direction="both")
    hist = hist.dropna(subset=["consumption_kwh"])
    if hist.empty:
        raise ValueError("Historical consumption records are required to generate forecasts.")

    kwh_buffer: list[float] = hist["consumption_kwh"].astype(float).tolist()
    last_ts = pd.Timestamp(hist["timestamp"].iloc[-1])
    temp_profile, hum_profile = _diurnal_weather_profile(hist.tail(24 * 14))

    predictions: list[dict[str, Any]] = []

    for step_idx in range(1, steps + 1):
        ts = last_ts + timedelta(hours=step_idx)
        hour = ts.hour
        day = ts.day
        month = ts.month
        dow = ts.dayofweek
        is_weekend = 1 if dow >= 5 else 0

        hour_sin = float(np.sin(2.0 * np.pi * hour / 24.0))
        hour_cos = float(np.cos(2.0 * np.pi * hour / 24.0))
        month_sin = float(np.sin(2.0 * np.pi * month / 12.0))
        month_cos = float(np.cos(2.0 * np.pi * month / 12.0))

        temperature = temp_profile[hour]
        humidity = hum_profile[hour]
        temp_squared = temperature ** 2

        lag_1 = kwh_buffer[-1]
        lag_24 = kwh_buffer[-24] if len(kwh_buffer) >= 24 else kwh_buffer[0]
        lag_168 = kwh_buffer[-168] if len(kwh_buffer) >= 168 else lag_24

        recent_24 = kwh_buffer[-24:]
        recent_168 = kwh_buffer[-168:]
        rolling_mean_24 = float(np.mean(recent_24))
        rolling_std_24 = float(np.std(recent_24)) if len(recent_24) > 1 else 0.0
        prev_day_mean = rolling_mean_24
        prev_week_mean = float(np.mean(recent_168))

        feature_map = {
            "hour": hour,
            "day": day,
            "month": month,
            "day_of_week": dow,
            "is_weekend": is_weekend,
            "hour_sin": hour_sin,
            "hour_cos": hour_cos,
            "month_sin": month_sin,
            "month_cos": month_cos,
            "temperature": temperature,
            "humidity": humidity,
            "temp_squared": temp_squared,
            "lag_1": lag_1,
            "lag_24": lag_24,
            "lag_168": lag_168,
            "rolling_mean_24": rolling_mean_24,
            "rolling_std_24": rolling_std_24,
            "prev_day_mean": prev_day_mean,
            "prev_week_mean": prev_week_mean,
        }

        X_row = np.array([[feature_map[c] for c in feature_cols]], dtype=float)
        pred_kwh = max(0.0, float(model.predict(X_row)[0]))
        kwh_buffer.append(pred_kwh)

        # Prediction interval widens modestly with horizon uncertainty
        horizon_scale = np.sqrt(1.0 + min(step_idx / 48.0, 2.5))
        margin = confidence_z * residual_std * horizon_scale
        lower_kwh = max(0.0, pred_kwh - margin)
        upper_kwh = pred_kwh + margin

        predictions.append(
            {
                "timestamp": ts.isoformat(),
                "predicted_kwh": round(pred_kwh, 3),
                "lower_bound_kwh": round(lower_kwh, 3),
                "upper_bound_kwh": round(upper_kwh, 3),
                "temperature": round(temperature, 2),
                "humidity": round(humidity, 2),
                "is_peak_hour": 17 <= hour <= 21 or 9 <= hour <= 11,
            }
        )

    return predictions
