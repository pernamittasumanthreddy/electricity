from __future__ import annotations

import os
import tempfile
from pathlib import Path
from typing import Any

os.environ.setdefault("MPLCONFIGDIR", str(Path(tempfile.gettempdir()) / "smart_energy_mpl"))

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


def evaluate_predictions(
    y_true: np.ndarray, y_pred: np.ndarray
) -> dict[str, float]:
    """Calculate regression metrics on unseen test data."""
    y_true_arr = np.asarray(y_true, dtype=float)
    y_pred_arr = np.maximum(0.0, np.asarray(y_pred, dtype=float))

    mae = float(mean_absolute_error(y_true_arr, y_pred_arr))
    rmse = float(np.sqrt(mean_squared_error(y_true_arr, y_pred_arr)))
    r2 = float(r2_score(y_true_arr, y_pred_arr)) if len(y_true_arr) > 1 else 0.0

    non_zero = np.abs(y_true_arr) > 1e-6
    if np.any(non_zero):
        mape = float(
            np.mean(
                np.abs((y_true_arr[non_zero] - y_pred_arr[non_zero]) / y_true_arr[non_zero])
            )
            * 100.0
        )
    else:
        mape = 0.0

    residuals = y_true_arr - y_pred_arr
    residual_std = float(np.std(residuals)) if len(residuals) > 1 else mae

    return {
        "mae": round(mae, 4),
        "rmse": round(rmse, 4),
        "r2_score": round(r2, 4),
        "mape": round(mape, 2),
        "residual_std": round(max(residual_std, 0.5), 4),
    }


def extract_feature_importances(
    estimator: Any, feature_columns: list[str], top_k: int = 8
) -> list[dict[str, Any]]:
    """Extract normalized feature importance weights from tree, linear, or pipeline models."""
    target = estimator.named_steps.get("regressor", estimator) if hasattr(estimator, "named_steps") else estimator

    raw_weights: np.ndarray | None = None
    if hasattr(target, "feature_importances_"):
        raw_weights = np.asarray(target.feature_importances_, dtype=float)
    elif hasattr(target, "coef_"):
        raw_weights = np.abs(np.asarray(target.coef_, dtype=float).ravel())

    if raw_weights is None or len(raw_weights) != len(feature_columns):
        return []

    total = float(np.sum(raw_weights))
    if total <= 1e-12:
        return []

    items = [
        {"feature": col, "importance_pct": round((float(w) / total) * 100.0, 2)}
        for col, w in zip(feature_columns, raw_weights)
    ]
    items.sort(key=lambda x: x["importance_pct"], reverse=True)
    return items[:top_k]


def save_actual_vs_predicted_plot(
    timestamps: list[str],
    y_true: np.ndarray,
    y_pred: np.ndarray,
    model_name: str,
    output_path: Path,
) -> str:
    """Render dark-theme diagnostic actual vs predicted chart using Matplotlib."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    fig, ax = plt.subplots(figsize=(10, 4.2), facecolor="#101510")
    ax.set_facecolor("#192019")

    limit = min(len(timestamps), 168)
    x = np.arange(limit)
    ax.plot(x, y_true[-limit:], color="#F5F7F0", linewidth=1.6, label="Actual kWh")
    ax.plot(
        x,
        y_pred[-limit:],
        color="#B7F56A",
        linewidth=1.8,
        linestyle="--",
        label=f"Predicted ({model_name})",
    )
    ax.set_title(f"Test Evaluation: {model_name}", color="#F5F7F0", fontsize=12)
    ax.set_ylabel("Consumption (kWh)", color="#A3AD9F")
    ax.set_xlabel("Chronological Test Hours", color="#A3AD9F")
    ax.tick_params(colors="#A3AD9F")
    for spine in ax.spines.values():
        spine.set_color("#303B2F")
    ax.grid(color="#303B2F", linestyle=":", linewidth=0.7)
    ax.legend(facecolor="#101510", edgecolor="#303B2F", labelcolor="#F5F7F0")

    plt.tight_layout()
    fig.savefig(output_path, dpi=140, facecolor=fig.get_facecolor())
    plt.close(fig)
    return str(output_path)
