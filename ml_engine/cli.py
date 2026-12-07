from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

from ml_engine.evaluation.diagnostics import compute_residual_diagnostics
from ml_engine.prediction.anomaly import detect_consumption_anomalies
from ml_engine.prediction.forecaster import forecast_future_consumption
from ml_engine.preprocessing.cleaner import clean_energy_dataframe
from ml_engine.training.pipeline import train_and_evaluate_models


def run_cli_pipeline(
    csv_path: Path,
    output_dir: Path,
    meter_id: str | None = None,
    horizon: str = "24h",
    model_keys: list[str] | None = None,
) -> dict:
    """Run local end-to-end training, diagnostics, forecasting, and anomaly scan on a CSV file."""
    raw_df = pd.read_csv(csv_path)
    if meter_id and "meter_id" in raw_df.columns:
        raw_df = raw_df[raw_df["meter_id"].astype(str) == meter_id].copy()
        if raw_df.empty:
            raise ValueError(f"No rows found for meter_id='{meter_id}'.")

    prep_report, results = train_and_evaluate_models(
        raw_df=raw_df,
        save_dir=output_dir,
        model_keys=model_keys,
        meter_tag=(meter_id or "cli").lower(),
    )
    best = next(r for r in results if r.is_best)

    ts = [pt["timestamp"] for pt in best.actual_vs_predicted]
    y_true = np.array([pt["actual_kwh"] for pt in best.actual_vs_predicted])
    y_pred = np.array([pt["predicted_kwh"] for pt in best.actual_vs_predicted])
    diag = compute_residual_diagnostics(ts, y_true, y_pred)

    cleaned, _ = clean_energy_dataframe(raw_df)
    forecast = forecast_future_consumption(best.artifact_path, cleaned, horizon=horizon)
    anomalies = detect_consumption_anomalies(cleaned)

    summary = {
        "preprocessing": prep_report.to_dict(),
        "best_model": {
            "name": best.display_name,
            "metrics": best.metrics,
            "feature_importances": best.feature_importances,
            "diagnostics": diag,
        },
        "forecast_steps": len(forecast),
        "total_forecast_kwh": round(sum(p["predicted_kwh"] for p in forecast), 2),
        "anomalies_found": len(anomalies),
    }

    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / "cli_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description="Smart Energy ML Pipeline CLI")
    parser.add_argument("--csv", required=True, type=Path, help="Path to energy CSV dataset")
    parser.add_argument("--out", default=Path("ml_engine/saved_models/cli_run"), type=Path)
    parser.add_argument("--meter", default=None, help="Optional meter_id filter")
    parser.add_argument("--horizon", default="24h", choices=["24h", "7d", "30d"])
    args = parser.parse_args()

    result = run_cli_pipeline(args.csv, args.out, meter_id=args.meter, horizon=args.horizon)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
