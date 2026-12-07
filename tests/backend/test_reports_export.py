import pytest
from rest_framework.test import APIClient

from accounts.models import User


@pytest.mark.django_db
def test_reports_require_auth_and_return_valid_mime():
    client = APIClient()
    assert client.get("/api/reports/export/csv/").status_code == 401

    user = User.objects.create_user(username="rep_u", email="rep@gridmind.ai", password="StrongPassword@123")
    client.force_authenticate(user=user)

    csv_res = client.get("/api/reports/export/csv/")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res["Content-Type"]

    pdf_res = client.get("/api/reports/export/pdf/")
    assert pdf_res.status_code == 200
    assert pdf_res.content.startswith(b"%PDF")
