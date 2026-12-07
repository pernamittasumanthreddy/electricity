import pytest
from django.core.files.uploadedfile import SimpleUploadedFile

from anomaly_detection.tasks import scan_meter_anomalies_task
from datasets.validators import DatasetValidationError, MAX_CSV_UPLOAD_BYTES, validate_csv_upload
from energy.models import EnergyConsumptionRecord, EnergyMeter
from forecasting.tasks import train_meter_models_task
from ml_engine.sample_data import generate_sample_energy_dataset
from django.utils import timezone as dj_tz
import pandas as pd


def test_validate_csv_upload_checks_empty_and_size():
    with pytest.raises(DatasetValidationError, match="required"):
        validate_csv_upload(None)

    empty_file = SimpleUploadedFile("empty.csv", b"", content_type="text/csv")
    with pytest.raises(DatasetValidationError, match="empty"):
        validate_csv_upload(empty_file)

    ok_file = SimpleUploadedFile("ok.csv", b"timestamp,consumption_kwh\n", content_type="text/csv")
    assert validate_csv_upload(ok_file) == ok_file
    assert MAX_CSV_UPLOAD_BYTES == 20 * 1024 * 1024


@pytest.mark.django_db
def test_celery_eager_training_and_anomaly_tasks(tmp_path, settings):
    settings.ML_MODELS_DIR = tmp_path / "models"
    settings.CELERY_TASK_ALWAYS_EAGER = True

    meter = EnergyMeter.objects.create(meter_code="MTR-CELERY", name="Celery Meter")
    df = generate_sample_energy_dataset(days=10, seed=3)
    sub = df[df["meter_id"] == "MTR-HQ-01"].head(72)
    records = [
        EnergyConsumptionRecord(
            meter=meter,
            timestamp=dj_tz.make_aware(pd.Timestamp(r.timestamp).to_pydatetime()),
            consumption_kwh=float(r.consumption_kwh),
            temperature=float(r.temperature),
            humidity=float(r.humidity),
        )
        for r in sub.itertuples()
    ]
    EnergyConsumptionRecord.objects.bulk_create(records)

    train_res = train_meter_models_task(meter.id, model_keys=["linear_regression"])
    assert train_res["meter_code"] == "MTR-CELERY"
    assert train_res["rmse"] >= 0.0

    anom_res = scan_meter_anomalies_task(meter.id)
    assert anom_res["meter_code"] == "MTR-CELERY"
    assert anom_res["anomalies_detected"] >= 0
