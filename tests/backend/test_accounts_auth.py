import pytest
from rest_framework.test import APIClient

from accounts.models import User, UserProfile


@pytest.mark.django_db
def test_login_by_email_and_profile_update():
    client = APIClient()
    user = User.objects.create_user(
        username="email_login_user",
        email="el@gridmind.ai",
        password="StrongPassword@123",
        role=User.Role.ANALYST,
    )
    UserProfile.objects.create(user=user)

    res = client.post("/api/auth/login/", {"username": "el@gridmind.ai", "password": "StrongPassword@123"}, format="json")
    assert res.status_code == 200
    token = res.data["tokens"]["access"]

    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    patch_res = client.patch("/api/auth/profile/", {"organization": "SolarLab", "alert_threshold_pct": 15.0}, format="json")
    assert patch_res.status_code == 200
    assert patch_res.data["profile"]["organization"] == "SolarLab"


@pytest.mark.django_db
def test_forgot_and_reset_password_flow():
    client = APIClient()
    user = User.objects.create_user(username="reset_u", email="reset@gridmind.ai", password="OldPassword@123")
    UserProfile.objects.create(user=user)

    forgot = client.post("/api/auth/forgot-password/", {"email": "reset@gridmind.ai"}, format="json")
    assert forgot.status_code == 200
    token = forgot.data["reset_token"]

    confirm = client.post("/api/auth/reset-password/", {"token": token, "new_password": "NewPassword@456"}, format="json")
    assert confirm.status_code == 200

    login = client.post("/api/auth/login/", {"username": "reset_u", "password": "NewPassword@456"}, format="json")
    assert login.status_code == 200
