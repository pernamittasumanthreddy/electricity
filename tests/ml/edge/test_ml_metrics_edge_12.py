"""Regression metrics edge test #12."""

import numpy as np
from ml_engine.evaluation.metrics import evaluate_predictions

def test_metrics_nonnegative_clamp_12() -> None:
    y_true = np.array([12.0, 14.0, 16.0])
    y_pred = np.array([12.0, 14.0, 16.0])
    res = evaluate_predictions(y_true, y_pred)
    assert res['mae'] == 0.0
    assert res['rmse'] == 0.0
