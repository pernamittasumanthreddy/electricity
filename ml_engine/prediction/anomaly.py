from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler


def detect_consumption_anomalies(
    df: pd.DataFrame,
    contamination: float = 0.035,
    lookback_limit: int = 720,
) -> list[dict[str, Any]]:
    """
    Detect contextual consumption anomalies using Isolation Forest + hourly/weekend baseline comparison.
    Normal predictable peak hours are NOT blindly labeled as anomalies.
    """
    if len(df) < 24:
        return []

    work = df.sort_values("timestamp").copy()
    work["timestamp"] = pd.to_datetime(work["timestamp"], errors="coerce")
    work["consumption_kwh"] = pd.to_numeric(work["consumption_kwh"], errors="coerce")
    work = work.dropna(subset=["timestamp", "consumption_kwh"]).reset_index(drop=True)
    if len(work) < 24:
        return []

    work["hour"] = work["timestamp"].dt.hour
    work["is_weekend"] = (work["timestamp"].dt.dayofweek >= 5).astype(int)

    # Contextual baseline per (hour, is_weekend)
    grouped = work.groupby(["hour", "is_weekend"])["consumption_kwh"]
    work["ctx_median"] = grouped.transform("median")
    work["ctx_q25"] = grouped.transform(lambda s: s.quantile(0.25))
    work["ctx_q75"] = grouped.transform(lambda s: s.quantile(0.75))
    work["ctx_iqr"] = (work["ctx_q75"] - work["ctx_q25"]).clip(lower=1.5)

    work["expected_min"] = (work["ctx_q25"] - 1.5 * work["ctx_iqr"]).clip(lower=0.0)
    work["expected_max"] = work["ctx_q75"] + 1.5 * work["ctx_iqr"]
    work["residual"] = work["consumption_kwh"] - work["ctx_median"]
    work["z_ctx"] = work["residual"] / (work["ctx_iqr"] * 0.7413)
    work["delta_1h"] = work["consumption_kwh"].diff().fillna(0.0)

    work["hour_sin"] = np.sin(2.0 * np.pi * work["hour"] / 24.0)
    work["hour_cos"] = np.cos(2.0 * np.pi * work["hour"] / 24.0)
    if "temperature" in work.columns:
        temp_col = pd.to_numeric(work["temperature"], errors="coerce").fillna(22.0)
    else:
        temp_col = pd.Series(22.0, index=work.index)

    features = np.column_stack(
        [
            work["consumption_kwh"].to_numpy(dtype=float),
            work["residual"].to_numpy(dtype=float),
            work["delta_1h"].to_numpy(dtype=float),
            work["hour_sin"].to_numpy(dtype=float),
            work["hour_cos"].to_numpy(dtype=float),
            work["is_weekend"].to_numpy(dtype=float),
            temp_col.to_numpy(dtype=float),
        ]
    )

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(features)

    iso = IsolationForest(
        n_estimators=150,
        contamination=min(max(contamination, 0.01), 0.15),
        random_state=42,
    )
    preds = iso.fit_predict(X_scaled)
    scores = iso.decision_function(X_scaled)  # lower = more anomalous

    work["iso_flag"] = preds == -1
    work["iso_score"] = scores

    # Evaluate recent window while using full history for baseline accuracy
    recent = work.tail(lookback_limit)
    anomalies: list[dict[str, Any]] = []

    for _, row in recent.iterrows():
        val = float(row["consumption_kwh"])
        exp_min = float(row["expected_min"])
        exp_max = float(row["expected_max"])
        ctx_med = float(row["ctx_median"])
        z_ctx = float(row["z_ctx"])
        delta_1h = float(row["delta_1h"])
        hour = int(row["hour"])

        # Only flag if IsolationForest flagged it AND it genuinely deviates from its contextual range
        outside_band = val > exp_max * 1.08 or val < exp_min * 0.65
        sudden_jump = abs(delta_1h) > max(ctx_med * 0.65, 12.0)

        if not (bool(row["iso_flag"]) and (outside_band or sudden_jump)):
            continue

        ratio = (val / max(ctx_med, 1e-3)) - 1.0
        abs_z = abs(z_ctx)

        if abs_z >= 4.5 or val > exp_max * 1.65:
            severity = "CRITICAL"
        elif abs_z >= 3.2 or val > exp_max * 1.35:
            severity = "HIGH"
        elif abs_z >= 2.2:
            severity = "MEDIUM"
        else:
            severity = "LOW"

        is_night = hour < 5 or hour >= 23
        if val > exp_max and is_night:
            category = "NIGHTTIME_SURGE"
            explanation = (
                f"Unusual nighttime electricity surge at {hour:02d}:00: "
                f"{val:.1f} kWh vs expected {exp_min:.1f}–{exp_max:.1f} kWh "
                f"({ratio * 100:+.0f}% vs contextual nocturnal baseline)."
            )
        elif val > exp_max:
            category = "UNEXPECTED_SPIKE"
            explanation = (
                f"Unexpected load spike ({val:.1f} kWh vs expected {exp_min:.1f}–{exp_max:.1f} kWh, "
                f"{ratio * 100:+.0f}% above typical demand for this hour)."
            )
        elif val < exp_min:
            category = "ABNORMAL_DROP"
            explanation = (
                f"Abnormal consumption drop ({val:.1f} kWh vs expected {exp_min:.1f}–{exp_max:.1f} kWh); "
                "possible equipment outage or sensor interruption."
            )
        else:
            category = "SUDDEN_SHIFT"
            explanation = (
                f"Sudden 1-hour step change of {delta_1h:+.1f} kWh detected by Isolation Forest "
                f"(recorded {val:.1f} kWh)."
            )

        anomalies.append(
            {
                "timestamp": pd.Timestamp(row["timestamp"]).isoformat(),
                "consumption_kwh": round(val, 3),
                "expected_min_kwh": round(exp_min, 3),
                "expected_max_kwh": round(exp_max, 3),
                "anomaly_score": round(float(-row["iso_score"]), 4),
                "severity": severity,
                "category": category,
                "explanation": explanation,
            }
        )

    return anomalies
