import pytest
from rest_framework.test import APIClient

from accounts.models import User
from energy.models import EnergyMeter


@pytest.mark.django_db
def test_forecasting_requires_minimum_records_and_valid_horizon():
    client = APIClient()
    user = User.objects.create_user(username="fc_u", email="fc@gridmind.ai", password="StrongPassword@123")
    meter = EnergyMeter.objects.create(meter_code="MTR-EMPTY", name="Empty Meter")
    client.force_authenticate(user=user)

    bad_horizon = client.post("/api/forecasting/predict/", {"meter_id": meter.id, "horizon": "100d"}, format="json")
    assert bad_horizon.status_code == 400

    few_records = client.post("/api/forecasting/train/", {"meter_id": meter.id}, format="json")
    assert few_records.status_code == 400
    assert "At least 24" in few_records.data["detail"]
