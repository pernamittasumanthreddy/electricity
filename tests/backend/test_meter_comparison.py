from datetime import datetime, timedelta, timezone
import pytest
from rest_framework.test import APIClient

from accounts.models import User
from energy.models import EnergyConsumptionRecord, EnergyMeter


@pytest.mark.django_db
def test_compare_meters_endpoint_returns_hourly_overlay():
    client = APIClient()
    user = User.objects.create_user(username="cmp_u", email="cmp@gridmind.ai", password="StrongPassword@123")
    m1 = EnergyMeter.objects.create(meter_code="MTR-A", name="Building A")
    m2 = EnergyMeter.objects.create(meter_code="MTR-B", name="Building B")

    base_dt = datetime(2025, 4, 1, 0, 0, tzinfo=timezone.utc)
    records = []
    for h in range(24):
        ts = base_dt + timedelta(hours=h)
        records.append(EnergyConsumptionRecord(meter=m1, timestamp=ts, consumption_kwh=50.0 + h))
        records.append(EnergyConsumptionRecord(meter=m2, timestamp=ts, consumption_kwh=30.0 + h * 0.5))
    EnergyConsumptionRecord.objects.bulk_create(records)

    client.force_authenticate(user=user)
    res = client.get("/api/analytics/compare-meters/")
    assert res.status_code == 200
    assert len(res.data["meters"]) == 2
    assert len(res.data["hourly_overlay"]) == 24
    assert "MTR-A" in res.data["hourly_overlay"][0]
    assert "MTR-B" in res.data["hourly_overlay"][0]
