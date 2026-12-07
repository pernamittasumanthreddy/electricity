from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd


def compute_residual_diagnostics(
    timestamps: list[str],
    y_true: np.ndarray,
    y_pred: np.ndarray,
    peak_hours: tuple[int, int] = (17, 21),
    tolerance_pct: float = 10.0,
) -> dict[str, Any]:
    """Summarize residual bias, tail error, and peak vs off-peak RMSE on test predictions."""
    actual = np.asarray(y_true, dtype=float)
    predicted = np.maximum(0.0, np.asarray(y_pred, dtype=float))
    if len(actual) == 0:
        raise ValueError("Cannot compute diagnostics on empty prediction array.")

    residuals = actual - predicted
    abs_err = np.abs(residuals)
    hours = pd.to_datetime(timestamps).hour.to_numpy()
    peak_mask = (hours >= peak_hours[0]) & (hours <= peak_hours[1])

    def _rmse(arr: np.ndarray) -> float:
        return round(float(np.sqrt(np.mean(arr ** 2))), 4) if len(arr) > 0 else 0.0

    rel_err_pct = (abs_err / np.maximum(np.abs(actual), 1e-6)) * 100.0
    within_tol = float(np.mean(rel_err_pct <= tolerance_pct) * 100.0)

    return {
        "sample_count": int(len(actual)),
        "mean_bias_kwh": round(float(np.mean(residuals)), 4),
        "p95_abs_error_kwh": round(float(np.percentile(abs_err, 95)), 4),
        "max_abs_error_kwh": round(float(np.max(abs_err)), 4),
        "peak_window_rmse": _rmse(residuals[peak_mask]),
        "off_peak_rmse": _rmse(residuals[~peak_mask]),
        "within_tolerance_pct": round(within_tol, 2),
        "tolerance_threshold_pct": tolerance_pct,
    }
