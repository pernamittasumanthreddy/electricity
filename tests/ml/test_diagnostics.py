from pathlib import Path
import numpy as np
import pytest

from ml_engine.cli import run_cli_pipeline
from ml_engine.evaluation.diagnostics import compute_residual_diagnostics
from ml_engine.sample_data import generate_sample_energy_dataset


def test_residual_diagnostics_computes_peak_and_offpeak_rmse():
    timestamps = [f"2025-05-01 {h:02d}:00:00" for h in range(24)]
    actual = np.full(24, 50.0)
    pred = actual.copy()
    pred[18] = 60.0  # 10 kWh error inside 17-21 peak window

    diag = compute_residual_diagnostics(timestamps, actual, pred)
    assert diag["sample_count"] == 24
    assert diag["max_abs_error_kwh"] == 10.0
    assert diag["peak_window_rmse"] > diag["off_peak_rmse"]
    assert diag["off_peak_rmse"] == 0.0


def test_residual_diagnostics_rejects_empty():
    with pytest.raises(ValueError, match="empty"):
        compute_residual_diagnostics([], np.array([]), np.array([]))


def test_cli_pipeline_end_to_end(tmp_path: Path):
    csv_file = tmp_path / "sample.csv"
    generate_sample_energy_dataset(csv_file, days=14, seed=21)

    summary = run_cli_pipeline(
        csv_path=csv_file,
        output_dir=tmp_path / "out",
        meter_id="MTR-HQ-01",
        horizon="24h",
        model_keys=["linear_regression", "random_forest"],
    )
    assert summary["forecast_steps"] == 24
    assert summary["total_forecast_kwh"] > 0
    assert (tmp_path / "out" / "cli_summary.json").exists()
