import pytest
from rest_framework.test import APIClient

from accounts.models import User
from energy.models import ElectricityTariff, EnergyMeter


@pytest.mark.django_db
def test_tariff_validation_and_meter_permissions():
    client = APIClient()
    regular = User.objects.create_user(username="reg_u", email="reg@gridmind.ai", password="StrongPassword@123", role=User.Role.USER)
    analyst = User.objects.create_user(username="ana_u", email="ana@gridmind.ai", password="StrongPassword@123", role=User.Role.ANALYST)

    client.force_authenticate(user=regular)
    forbidden = client.post("/api/energy/meters/", {"meter_code": "M-1", "name": "Meter 1"}, format="json")
    assert forbidden.status_code == 403

    bad_tariff = client.post("/api/energy/tariffs/", {"name": "Bad", "flat_rate_per_kwh": -0.5}, format="json")
    assert bad_tariff.status_code == 400

    client.force_authenticate(user=analyst)
    ok_meter = client.post("/api/energy/meters/", {"meter_code": "M-ANA", "name": "Analyst Meter"}, format="json")
    assert ok_meter.status_code == 201
    assert EnergyMeter.objects.filter(meter_code="M-ANA").exists()

    ok_tariff = client.post(
        "/api/energy/tariffs/",
        {"name": "Night Plan", "flat_rate_per_kwh": 0.12, "peak_rate_per_kwh": 0.2, "off_peak_rate_per_kwh": 0.06, "is_default": True},
        format="json",
    )
    assert ok_tariff.status_code == 201
    assert ElectricityTariff.objects.filter(name="Night Plan", is_default=True).exists()
