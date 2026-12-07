from pathlib import Path
import numpy as np
import pandas as pd

from ml_engine.feature_engineering.features import (
    BASE_FEATURE_COLUMNS,
    build_time_and_lag_features,
    chronological_train_test_split,
)
from ml_engine.prediction.anomaly import detect_consumption_anomalies
from ml_engine.prediction.forecaster import forecast_future_consumption
from ml_engine.preprocessing.cleaner import clean_energy_dataframe
from ml_engine.sample_data import generate_sample_energy_dataset
from ml_engine.training.pipeline import train_and_evaluate_models


def test_preprocessing_cleans_duplicates_and_missing():
    raw = pd.DataFrame(
        {
            "timestamp": [
                "2025-01-01 00:00:00",
                "2025-01-01 00:00:00",  # duplicate
                "2025-01-01 01:00:00",
                "2025-01-01 02:00:00",
            ],
            "consumption_kwh": [40.0, 40.0, np.nan, 46.0],
            "temperature": [20.0, 20.0, 21.0, 22.0],
        }
    )
    cleaned, report = clean_energy_dataframe(raw)
    assert report.duplicates_removed == 1
    assert report.cleaned_rows == 3
    assert not cleaned["consumption_kwh"].isna().any()
    assert np.isclose(cleaned.loc[1, "consumption_kwh"], 43.0)


def test_causal_features_and_chronological_split():
    df = generate_sample_energy_dataset(days=20, seed=7)
    one_meter = df[df["meter_id"] == "MTR-HQ-01"].copy()
    cleaned, _ = clean_energy_dataframe(one_meter)
    featured = build_time_and_lag_features(cleaned)

    for col in BASE_FEATURE_COLUMNS:
        assert col in featured.columns

    train_df, test_df = chronological_train_test_split(featured, test_ratio=0.2)
    assert train_df["timestamp"].max() < test_df["timestamp"].min()


def test_training_evaluation_and_recursive_forecasting(tmp_path: Path):
    df = generate_sample_energy_dataset(days=30, seed=11)
    one_meter = df[df["meter_id"] == "MTR-HQ-01"].copy()

    prep_report, outputs = train_and_evaluate_models(
        raw_df=one_meter,
        save_dir=tmp_path,
        model_keys=["linear_regression", "random_forest", "xgboost"],
        meter_tag="test_mtr",
    )
    assert prep_report.cleaned_rows > 500
    assert len(outputs) == 3
    assert sum(1 for o in outputs if o.is_best) == 1

    best = next(o for o in outputs if o.is_best)
    assert Path(best.artifact_path).exists()
    assert best.metrics["r2_score"] > 0.65
    assert best.metrics["mae"] >= 0.0
    assert len(best.feature_importances) > 0
    assert abs(sum(f["importance_pct"] for f in best.feature_importances) - 100.0) <= 100.0

    cleaned, _ = clean_energy_dataframe(one_meter)
    preds = forecast_future_consumption(best.artifact_path, cleaned, horizon="24h")
    assert len(preds) == 24
    assert all(p["predicted_kwh"] >= 0.0 for p in preds)
    assert all(p["upper_bound_kwh"] >= p["predicted_kwh"] >= p["lower_bound_kwh"] for p in preds)


def test_isolation_forest_anomaly_detection():
    df = generate_sample_energy_dataset(days=45, seed=42)
    one_meter = df[df["meter_id"] == "MTR-HQ-01"].copy()
    cleaned, _ = clean_energy_dataframe(one_meter)
    anomalies = detect_consumption_anomalies(cleaned)
    assert len(anomalies) >= 1
    assert all("explanation" in a and "severity" in a for a in anomalies)


def test_ml_engine_handles_missing_weather_small_dataset_and_utc_timestamps(tmp_path: Path):
    """Ensure training, forecasting, and anomaly detection work cleanly even without weather columns."""
    ts = pd.date_range("2025-02-01", periods=36, freq="h", tz="UTC")
    df_no_weather = pd.DataFrame(
        {
            "timestamp": [t.isoformat() for t in ts],
            "consumption_kwh": [40.0 + (i % 12) * 2.5 for i in range(36)],
            "temperature": [np.nan] * 36,
            "humidity": [None] * 36,
        }
    )
    prep, outputs = train_and_evaluate_models(
        raw_df=df_no_weather,
        save_dir=tmp_path,
        model_keys=["linear_regression", "random_forest", "xgboost", "lstm"],
        meter_tag="no_weather",
    )
    assert prep.cleaned_rows == 36
    assert len(outputs) == 4
    best = next(o for o in outputs if o.is_best)

    # Forecast with raw dataframe that still has NaN weather columns
    preds = forecast_future_consumption(best.artifact_path, df_no_weather, horizon="24h")
    assert len(preds) == 24
    assert all(np.isfinite(p["predicted_kwh"]) for p in preds)

    # Anomaly detection with NaN weather columns
    anomalies = detect_consumption_anomalies(df_no_weather)
    assert isinstance(anomalies, list)

