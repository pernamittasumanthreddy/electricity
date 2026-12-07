from rest_framework import serializers
from .models import AnomalyRecord


class AnomalyRecordSerializer(serializers.ModelSerializer):
    meter_code = serializers.CharField(source="meter.meter_code", read_only=True)
    meter_name = serializers.CharField(source="meter.name", read_only=True)

    class Meta:
        model = AnomalyRecord
        fields = [
            "id",
            "meter",
            "meter_code",
            "meter_name",
            "timestamp",
            "consumption_kwh",
            "expected_min_kwh",
            "expected_max_kwh",
            "anomaly_score",
            "severity",
            "category",
            "explanation",
            "is_resolved",
            "detected_at",
        ]
