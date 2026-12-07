from __future__ import annotations

import numpy as np
import pandas as pd


BASE_FEATURE_COLUMNS = [
    "hour",
    "day",
    "month",
    "day_of_week",
    "is_weekend",
    "hour_sin",
    "hour_cos",
    "month_sin",
    "month_cos",
    "temperature",
    "humidity",
    "temp_squared",
    "lag_1",
    "lag_24",
    "lag_168",
    "rolling_mean_24",
    "rolling_std_24",
    "prev_day_mean",
    "prev_week_mean",
]


def build_time_and_lag_features(
    df: pd.DataFrame, drop_na_lags: bool = True
) -> pd.DataFrame:
    """Create strictly causal time, weather, and lag features without data leakage."""
    work = df.sort_values("timestamp").copy()
    ts = pd.to_datetime(work["timestamp"])

    work["hour"] = ts.dt.hour
    work["day"] = ts.dt.day
    work["month"] = ts.dt.month
    work["day_of_week"] = ts.dt.dayofweek
    work["is_weekend"] = (work["day_of_week"] >= 5).astype(int)

    work["hour_sin"] = np.sin(2.0 * np.pi * work["hour"] / 24.0)
    work["hour_cos"] = np.cos(2.0 * np.pi * work["hour"] / 24.0)
    work["month_sin"] = np.sin(2.0 * np.pi * work["month"] / 12.0)
    work["month_cos"] = np.cos(2.0 * np.pi * work["month"] / 12.0)

    if "temperature" not in work.columns:
        work["temperature"] = 22.0
    else:
        work["temperature"] = pd.to_numeric(work["temperature"], errors="coerce").fillna(22.0)
    if "humidity" not in work.columns:
        work["humidity"] = 50.0
    else:
        work["humidity"] = pd.to_numeric(work["humidity"], errors="coerce").fillna(50.0)
    work["temp_squared"] = work["temperature"] ** 2

    if "meter_id" in work.columns and work["meter_id"].nunique() > 1:
        grp = work.groupby("meter_id")["consumption_kwh"]
        work["lag_1"] = grp.shift(1)
        work["lag_24"] = grp.shift(24)
        work["lag_168"] = grp.shift(168)
        shifted = grp.shift(1)
        work["rolling_mean_24"] = (
            shifted.groupby(work["meter_id"]).rolling(window=24, min_periods=1).mean().reset_index(level=0, drop=True)
        )
        work["rolling_std_24"] = (
            shifted.groupby(work["meter_id"]).rolling(window=24, min_periods=1).std().reset_index(level=0, drop=True).fillna(0.0)
        )
        work["prev_day_mean"] = work["rolling_mean_24"]
        work["prev_week_mean"] = (
            shifted.groupby(work["meter_id"]).rolling(window=168, min_periods=1).mean().reset_index(level=0, drop=True)
        )
    else:
        kwh = work["consumption_kwh"]
        # Strict shift(1) ensures only past consumption known at prediction time is used
        work["lag_1"] = kwh.shift(1)
        work["lag_24"] = kwh.shift(24)
        work["lag_168"] = kwh.shift(168)

        shifted = kwh.shift(1)
        work["rolling_mean_24"] = shifted.rolling(window=24, min_periods=1).mean()
        work["rolling_std_24"] = shifted.rolling(window=24, min_periods=1).std().fillna(0.0)
        work["prev_day_mean"] = shifted.rolling(window=24, min_periods=1).mean()
        work["prev_week_mean"] = shifted.rolling(window=168, min_periods=1).mean()

    if drop_na_lags:
        # For datasets shorter than 220 rows, fall back gracefully without leaking future values
        if len(work) > 220:
            work = work.dropna(subset=["lag_1", "lag_24", "lag_168"])
        else:
            work["lag_24"] = work["lag_24"].fillna(work["lag_1"])
            work["lag_168"] = work["lag_168"].fillna(work["lag_24"]).fillna(work["lag_1"])
            work = work.dropna(subset=["lag_1"])

    return work.reset_index(drop=True)


def chronological_train_test_split(
    df: pd.DataFrame, test_ratio: float = 0.2
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Split time-series dataset chronologically so future samples never leak into train."""
    if len(df) < 12:
        raise ValueError("At least 12 engineered rows are required for chronological split.")
    split_idx = int(len(df) * (1.0 - test_ratio))
    split_idx = max(6, min(split_idx, len(df) - 4))
    train_df = df.iloc[:split_idx].copy()
    test_df = df.iloc[split_idx:].copy()
    return train_df, test_df
