import pytest
from rest_framework.test import APIClient

from accounts.models import User


@pytest.mark.django_db
def test_public_preview_and_authenticated_empty_analytics():
    client = APIClient()
    pub = client.get("/api/analytics/public-preview/")
    assert pub.status_code == 200
    assert "best_model_name" in pub.data

    user = User.objects.create_user(username="anl_u", email="anl@gridmind.ai", password="StrongPassword@123")
    client.force_authenticate(user=user)
    ov = client.get("/api/analytics/overview/")
    assert ov.status_code == 200
    assert ov.data["total_consumption_kwh"] == 0.0
