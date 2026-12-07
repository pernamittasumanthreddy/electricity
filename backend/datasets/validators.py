from __future__ import annotations

from django.core.files.uploadedfile import UploadedFile


MAX_CSV_UPLOAD_BYTES = 20 * 1024 * 1024


class DatasetValidationError(ValueError):
    """Raised when an uploaded CSV file fails structural or size checks."""


def validate_csv_upload(uploaded_file: UploadedFile | None) -> UploadedFile:
    """Validate presence, extension, non-empty payload, and size constraints for CSV uploads."""
    if not uploaded_file:
        raise DatasetValidationError("CSV file is required under field 'file'.")
    if not uploaded_file.name.lower().endswith(".csv"):
        raise DatasetValidationError("Only .csv dataset files are supported.")
    if uploaded_file.size == 0:
        raise DatasetValidationError("Uploaded CSV file is empty.")
    if uploaded_file.size > MAX_CSV_UPLOAD_BYTES:
        raise DatasetValidationError("CSV file exceeds 20MB limit.")
    return uploaded_file
