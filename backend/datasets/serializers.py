from rest_framework import serializers
from .models import UploadedDataset


class UploadedDatasetSerializer(serializers.ModelSerializer):
    uploaded_by_username = serializers.CharField(source="uploaded_by.username", read_only=True)
    meter_code = serializers.CharField(source="meter.meter_code", read_only=True)

    class Meta:
        model = UploadedDataset
        fields = [
            "id",
            "name",
            "file",
            "uploaded_by",
            "uploaded_by_username",
            "meter",
            "meter_code",
            "status",
            "row_count",
            "cleaned_rows",
            "duplicates_removed",
            "missing_filled",
            "outlier_count",
            "date_start",
            "date_end",
            "validation_summary",
            "error_message",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "uploaded_by",
            "status",
            "row_count",
            "cleaned_rows",
            "duplicates_removed",
            "missing_filled",
            "outlier_count",
            "date_start",
            "date_end",
            "validation_summary",
            "error_message",
            "created_at",
        ]
