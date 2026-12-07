from pathlib import Path
import numpy as np

from ml_engine.evaluation.metrics import (
    evaluate_predictions,
    extract_feature_importances,
    save_actual_vs_predicted_plot,
)
from ml_engine.models.registry import build_estimator


def test_evaluate_predictions_perfect_and_error():
    y_true = np.array([10.0, 20.0, 30.0, 40.0])
    metrics = evaluate_predictions(y_true, y_true)
    assert metrics["mae"] == 0.0
    assert metrics["rmse"] == 0.0
    assert metrics["r2_score"] == 1.0


def test_extract_feature_importances_from_linear_pipeline():
    X = np.random.default_rng(1).normal(size=(30, 4))
    y = 3.0 * X[:, 0] + 0.5 * X[:, 1]
    est = build_estimator("linear_regression")
    est.fit(X, y)
    imp = extract_feature_importances(est, ["f0", "f1", "f2", "f3"], top_k=4)
    assert len(imp) == 4
    assert imp[0]["feature"] == "f0"


def test_save_actual_vs_predicted_plot_creates_png(tmp_path: Path):
    out = tmp_path / "eval.png"
    res = save_actual_vs_predicted_plot(
        ["2025-01-01T00:00:00", "2025-01-01T01:00:00"],
        np.array([40.0, 45.0]),
        np.array([41.0, 44.0]),
        "XGBoost",
        out,
    )
    assert Path(res).exists()
    assert Path(res).stat().st_size > 1000
