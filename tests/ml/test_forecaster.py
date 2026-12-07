from pathlib import Path
import pytest

from ml_engine.prediction.forecaster import forecast_future_consumption
from ml_engine.preprocessing.cleaner import clean_energy_dataframe
from ml_engine.sample_data import generate_sample_energy_dataset
from ml_engine.training.pipeline import train_and_evaluate_models


def test_forecaster_horizons_and_invalid_horizon(tmp_path: Path):
    df = generate_sample_energy_dataset(days=20, seed=5)
    m = df[df["meter_id"] == "MTR-HQ-01"].copy()
    _, outputs = train_and_evaluate_models(
        raw_df=m, save_dir=tmp_path, model_keys=["linear_regression"], meter_tag="h_test"
    )
    artifact = outputs[0].artifact_path
    cleaned, _ = clean_energy_dataframe(m)

    preds_7d = forecast_future_consumption(artifact, cleaned, horizon="7d")
    assert len(preds_7d) == 168

    preds_30d = forecast_future_consumption(artifact, cleaned, horizon="30d")
    assert len(preds_30d) == 720

    with pytest.raises(ValueError, match="Invalid horizon"):
        forecast_future_consumption(artifact, cleaned, horizon="90d")
