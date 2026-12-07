import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from accounts.models import User


@pytest.mark.django_db
def test_dataset_upload_rejects_non_csv_and_missing_columns(tmp_path, settings):
    settings.MEDIA_ROOT = tmp_path / "media"
    client = APIClient()
    user = User.objects.create_user(username="ds_u", email="ds@gridmind.ai", password="StrongPassword@123")
    client.force_authenticate(user=user)

    bad_ext = SimpleUploadedFile("bad.txt", b"hello", content_type="text/plain")
    res_ext = client.post("/api/datasets/upload/", {"file": bad_ext}, format="multipart")
    assert res_ext.status_code == 400

    bad_cols = SimpleUploadedFile("bad.csv", b"col_a,col_b\n1,2\n", content_type="text/csv")
    res_cols = client.post("/api/datasets/upload/", {"file": bad_cols}, format="multipart")
    assert res_cols.status_code == 400
