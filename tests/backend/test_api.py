import io
import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from accounts.models import User, UserProfile
from energy.models import ElectricityTariff, EnergyConsumptionRecord, EnergyMeter
from ml_engine.sample_data import generate_sample_energy_dataset


@pytest.mark.django_db
class TestSmartEnergyAPI:
    def setup_method(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="api_admin",
            email="api_admin@gridmind.ai",
            password="StrongPassword@123",
            role=User.Role.ADMIN,
        )
        UserProfile.objects.create(user=self.admin)

        self.regular = User.objects.create_user(
            username="api_user",
            email="api_user@gridmind.ai",
            password="StrongPassword@123",
            role=User.Role.USER,
        )
        UserProfile.objects.create(user=self.regular)

        self.meter = EnergyMeter.objects.create(
            meter_code="MTR-TEST-01",
            name="Test Smart Building",
            location="Lab Wing",
            owner=self.admin,
        )
        ElectricityTariff.objects.create(
            name="Test TOU Tariff",
            flat_rate_per_kwh=0.15,
            peak_rate_per_kwh=0.25,
            off_peak_rate_per_kwh=0.08,
            is_default=True,
        )

    def test_register_login_and_rbac(self):
        reg = self.client.post(
            "/api/auth/register/",
            {
                "username": "new_analyst",
                "email": "new_analyst@gridmind.ai",
                "password": "StrongPassword@123",
                "role": "ANALYST",
            },
            format="json",
        )
        assert reg.status_code == 201
        assert "tokens" in reg.data

        # Regular user cannot access admin summary
        self.client.force_authenticate(user=self.regular)
        denied = self.client.get("/api/analytics/admin-summary/")
        assert denied.status_code == 403

        # Admin can access admin summary
        self.client.force_authenticate(user=self.admin)
        allowed = self.client.get("/api/analytics/admin-summary/")
        assert allowed.status_code == 200
        assert allowed.data["total_users"] >= 3

    def test_csv_upload_train_predict_anomaly_and_reports(self, tmp_path, settings):
        settings.ML_MODELS_DIR = tmp_path / "models"
        settings.MEDIA_ROOT = tmp_path / "media"

        sample_df = generate_sample_energy_dataset(days=15, seed=9)
        one_meter_df = sample_df[sample_df["meter_id"] == "MTR-HQ-01"].copy()
        one_meter_df["meter_id"] = "MTR-TEST-01"
        csv_bytes = one_meter_df.to_csv(index=False).encode("utf-8")

        self.client.force_authenticate(user=self.admin)
        upload_file = SimpleUploadedFile("test_grid.csv", csv_bytes, content_type="text/csv")
        up_res = self.client.post(
            "/api/datasets/upload/",
            {"file": upload_file, "name": "Test Telemetry", "meter_id": self.meter.id},
            format="multipart",
        )
        assert up_res.status_code == 201
        assert EnergyConsumptionRecord.objects.filter(meter=self.meter).count() > 300

        # Train ML models
        tr_res = self.client.post(
            "/api/forecasting/train/",
            {"meter_id": self.meter.id, "model_keys": ["linear_regression", "random_forest"]},
            format="json",
        )
        assert tr_res.status_code == 201
        assert len(tr_res.data["models"]) == 2

        # Run 24h Prediction
        pred_res = self.client.post(
            "/api/forecasting/predict/",
            {"meter_id": self.meter.id, "horizon": "24h"},
            format="json",
        )
        assert pred_res.status_code == 201
        assert len(pred_res.data["records"]) == 24
        assert pred_res.data["estimated_cost"] > 0

        # Anomaly Scan & Recommendations
        anom_res = self.client.post("/api/anomalies/scan/", {"meter_id": self.meter.id}, format="json")
        assert anom_res.status_code == 200

        rec_res = self.client.post("/api/recommendations/generate/", {"meter_id": self.meter.id}, format="json")
        assert rec_res.status_code == 200
        assert len(rec_res.data["recommendations"]) >= 1

        # Analytics Overview & Peak Analysis
        ov_res = self.client.get(f"/api/analytics/overview/?meter_id={self.meter.id}")
        assert ov_res.status_code == 200
        assert ov_res.data["total_consumption_kwh"] > 0

        peak_res = self.client.get(f"/api/analytics/peak-analysis/?meter_id={self.meter.id}")
        assert peak_res.status_code == 200
        assert len(peak_res.data["heatmap"]) == 7

        # CSV and PDF reports
        csv_rep = self.client.get(f"/api/reports/export/csv/?meter_id={self.meter.id}")
        assert csv_rep.status_code == 200
        assert b"Consumption (kWh)" in csv_rep.content

        pdf_rep = self.client.get(f"/api/reports/export/pdf/?meter_id={self.meter.id}")
        assert pdf_rep.status_code == 200
        assert pdf_rep.content.startswith(b"%PDF")
