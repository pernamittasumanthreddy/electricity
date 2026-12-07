from datetime import datetime, timezone
import pytest
from rest_framework.test import APIClient

from accounts.models import User
from anomaly_detection.models import AnomalyRecord
from energy.models import EnergyMeter


@pytest.mark.django_db
def test_anomaly_list_filter_and_resolve():
    client = APIClient()
    user = User.objects.create_user(username="anom_u", email="anom@gridmind.ai", password="StrongPassword@123")
    meter = EnergyMeter.objects.create(meter_code="MTR-ANOM", name="Anom Meter")
    anom = AnomalyRecord.objects.create(
        meter=meter,
        timestamp=datetime(2025, 1, 2, 2, 0, tzinfo=timezone.utc),
        consumption_kwh=195.0,
        expected_min_kwh=35.0,
        expected_max_kwh=65.0,
        anomaly_score=0.25,
        severity=AnomalyRecord.Severity.CRITICAL,
        category="NIGHTTIME_SURGE",
        explanation="Nighttime surge",
    )
    client.force_authenticate(user=user)

    list_res = client.get(f"/api/anomalies/?meter_id={meter.id}&severity=CRITICAL")
    assert list_res.status_code == 200
    assert list_res.data["count"] == 1

    res = client.post(f"/api/anomalies/{anom.id}/resolve/", {}, format="json")
    assert res.status_code == 200
    assert res.data["is_resolved"] is True
