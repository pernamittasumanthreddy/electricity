"""Regression metrics edge test #07."""

import numpy as np
from ml_engine.evaluation.metrics import evaluate_predictions

def test_metrics_nonnegative_clamp_07() -> None:
    y_true = np.array([7.0, 9.0, 11.0])
    y_pred = np.array([7.0, 9.0, 11.0])
    res = evaluate_predictions(y_true, y_pred)
    assert res['mae'] == 0.0
    assert res['rmse'] == 0.0
