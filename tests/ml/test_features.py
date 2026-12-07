import numpy as np
import pandas as pd
import pytest

from ml_engine.feature_engineering.features import (
    BASE_FEATURE_COLUMNS,
    build_time_and_lag_features,
    chronological_train_test_split,
)


def test_cyclical_features_stay_within_unit_circle():
    df = pd.DataFrame(
        {
            "timestamp": pd.date_range("2025-03-01", periods=30, freq="h"),
            "consumption_kwh": np.linspace(30.0, 60.0, 30),
        }
    )
    feat = build_time_and_lag_features(df)
    assert (feat["hour_sin"].between(-1.0, 1.0)).all()
    assert (feat["hour_cos"].between(-1.0, 1.0)).all()
    assert set(BASE_FEATURE_COLUMNS).issubset(set(feat.columns))


def test_multi_meter_lags_do_not_cross_bleed():
    ts = pd.date_range("2025-03-01", periods=10, freq="h")
    df_a = pd.DataFrame({"timestamp": ts, "meter_id": "A", "consumption_kwh": np.full(10, 100.0)})
    df_b = pd.DataFrame({"timestamp": ts, "meter_id": "B", "consumption_kwh": np.full(10, 10.0)})
    combined = pd.concat([df_a, df_b], ignore_index=True)
    feat = build_time_and_lag_features(combined, drop_na_lags=False)
    b_rows = feat[feat["meter_id"] == "B"].dropna(subset=["lag_1"])
    assert (b_rows["lag_1"] == 10.0).all()


def test_chronological_split_rejects_tiny_dataframe():
    df = pd.DataFrame({"timestamp": pd.date_range("2025-03-01", periods=5, freq="h"), "consumption_kwh": [1, 2, 3, 4, 5]})
    with pytest.raises(ValueError, match="At least 12"):
        chronological_train_test_split(df)
