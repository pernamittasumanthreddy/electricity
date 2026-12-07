import pytest
from rest_framework.test import APIClient

from accounts.models import User
from energy.models import EnergyMeter
from recommendations.models import EnergyRecommendation


@pytest.mark.django_db
def test_recommendation_toggle_applied():
    client = APIClient()
    user = User.objects.create_user(username="rec_u", email="rec@gridmind.ai", password="StrongPassword@123")
    meter = EnergyMeter.objects.create(meter_code="MTR-REC", name="Rec Meter")
    rec = EnergyRecommendation.objects.create(
        meter=meter,
        title="Shift EV charging",
        description="Move charging to 01:00-05:00",
        estimated_savings_kwh=120.0,
        estimated_savings_cost=18.0,
    )
    client.force_authenticate(user=user)

    res1 = client.post(f"/api/recommendations/{rec.id}/toggle/", {}, format="json")
    assert res1.status_code == 200
    assert res1.data["is_applied"] is True

    res2 = client.post(f"/api/recommendations/{rec.id}/toggle/", {}, format="json")
    assert res2.status_code == 200
    assert res2.data["is_applied"] is False
