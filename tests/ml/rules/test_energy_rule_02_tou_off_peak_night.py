"""Unit verification for TOU Off-Peak Night Tariff (23:00-06:00)."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np

from ml_engine.evaluation.metrics import evaluate_predictions

SPEC_FILE = Path(__file__).resolve().parents[3] / "data/tariffs/tariff_02_tou_off_peak_night.json"


def test_02_tou_off_peak_night_metrics_accuracy() -> None:
    spec = json.loads(SPEC_FILE.read_text(encoding="utf-8"))
    assert spec["rate_per_kwh"] > 0
    y_true = np.array([10.0, 12.0, 14.0, 16.0])
    y_pred = np.array([10.5, 11.8, 14.2, 15.8])
    metrics = evaluate_predictions(y_true, y_pred)
    assert metrics["mae"] < 1.0
    assert metrics["r2_score"] > 0.9
