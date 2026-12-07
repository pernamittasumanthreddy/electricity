from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any
import time

import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import TimeSeriesSplit

from ml_engine.evaluation.metrics import (
    evaluate_predictions,
    extract_feature_importances,
    save_actual_vs_predicted_plot,
)
from ml_engine.feature_engineering.features import (
    BASE_FEATURE_COLUMNS,
    build_time_and_lag_features,
    chronological_train_test_split,
)
from ml_engine.models.registry import MODEL_DISPLAY_NAMES, build_estimator
from ml_engine.preprocessing.cleaner import PreprocessingReport, clean_energy_dataframe


DEFAULT_MODEL_KEYS = ["linear_regression", "random_forest", "xgboost", "lstm"]


@dataclass
class ModelTrainingOutput:
    model_key: str
    display_name: str
    artifact_path: str
    plot_path: str
    metrics: dict[str, float]
    cv_rmse: float
    training_seconds: float
    is_best: bool
    actual_vs_predicted: list[dict[str, Any]]
    feature_importances: list[dict[str, Any]]


def train_and_evaluate_models(
    raw_df: pd.DataFrame,
    save_dir: Path,
    model_keys: list[str] | None = None,
    test_ratio: float = 0.2,
    meter_tag: str = "default",
) -> tuple[PreprocessingReport, list[ModelTrainingOutput]]:
    """Run full preprocessing, causal feature engineering, CV, test evaluation, and Joblib persistence."""
    cleaned_df, prep_report = clean_energy_dataframe(raw_df)
    featured_df = build_time_and_lag_features(cleaned_df, drop_na_lags=True)

    train_df, test_df = chronological_train_test_split(featured_df, test_ratio=test_ratio)
    feature_cols = list(BASE_FEATURE_COLUMNS)

    X_train = train_df[feature_cols].to_numpy(dtype=float)
    y_train = train_df["consumption_kwh"].to_numpy(dtype=float)
    X_test = test_df[feature_cols].to_numpy(dtype=float)
    y_test = test_df["consumption_kwh"].to_numpy(dtype=float)
    test_timestamps = [pd.Timestamp(t).isoformat() for t in test_df["timestamp"]]

    keys = model_keys or DEFAULT_MODEL_KEYS
    save_dir.mkdir(parents=True, exist_ok=True)
    plots_dir = save_dir / "plots"

    results: list[ModelTrainingOutput] = []

    n_splits = min(3, max(2, len(X_train) // 24))
    tscv = TimeSeriesSplit(n_splits=n_splits) if len(X_train) >= 18 else None

    for key in keys:
        t0 = time.perf_counter()
        cv_rmses: list[float] = []
        if tscv is not None:
            for tr_idx, val_idx in tscv.split(X_train):
                cv_est = build_estimator(key)
                cv_est.fit(X_train[tr_idx], y_train[tr_idx])
                val_pred = np.maximum(0.0, cv_est.predict(X_train[val_idx]))
                cv_metrics = evaluate_predictions(y_train[val_idx], val_pred)
                cv_rmses.append(cv_metrics["rmse"])

        estimator = build_estimator(key)
        estimator.fit(X_train, y_train)
        y_pred = np.maximum(0.0, estimator.predict(X_test))
        elapsed = round(time.perf_counter() - t0, 3)

        metrics = evaluate_predictions(y_test, y_pred)
        cv_rmse = round(float(np.mean(cv_rmses)) if cv_rmses else metrics["rmse"], 4)
        importances = extract_feature_importances(estimator, feature_cols)

        artifact_path = save_dir / f"{meter_tag}_{key}.joblib"
        payload = {
            "model": estimator,
            "model_key": key,
            "display_name": MODEL_DISPLAY_NAMES.get(key, key),
            "feature_columns": feature_cols,
            "metrics": metrics,
            "cv_rmse": cv_rmse,
            "residual_std": metrics["residual_std"],
            "feature_importances": importances,
            "train_rows": len(train_df),
            "test_rows": len(test_df),
        }
        joblib.dump(payload, artifact_path)

        plot_path = save_actual_vs_predicted_plot(
            test_timestamps,
            y_test,
            y_pred,
            MODEL_DISPLAY_NAMES.get(key, key),
            plots_dir / f"{meter_tag}_{key}_eval.png",
        )

        # Keep up to 168 points (7 days hourly) for rich UI comparison charts
        sample_slice = slice(-min(len(test_timestamps), 168), None)
        comparison = [
            {
                "timestamp": ts,
                "actual_kwh": round(float(act), 3),
                "predicted_kwh": round(float(pred), 3),
            }
            for ts, act, pred in zip(
                test_timestamps[sample_slice],
                y_test[sample_slice],
                y_pred[sample_slice],
            )
        ]

        results.append(
            ModelTrainingOutput(
                model_key=key,
                display_name=MODEL_DISPLAY_NAMES.get(key, key),
                artifact_path=str(artifact_path),
                plot_path=plot_path,
                metrics=metrics,
                cv_rmse=cv_rmse,
                training_seconds=elapsed,
                is_best=False,
                actual_vs_predicted=comparison,
                feature_importances=importances,
            )
        )

    # Select best model on unseen chronological test RMSE (tie-breaker: R²)
    best_idx = min(
        range(len(results)),
        key=lambda i: (results[i].metrics["rmse"], -results[i].metrics["r2_score"]),
    )
    results[best_idx].is_best = True
    return prep_report, results
