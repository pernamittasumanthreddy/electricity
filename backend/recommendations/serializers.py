from rest_framework import serializers
from .models import EnergyRecommendation


class EnergyRecommendationSerializer(serializers.ModelSerializer):
    meter_code = serializers.CharField(source="meter.meter_code", read_only=True)

    class Meta:
        model = EnergyRecommendation
        fields = [
            "id",
            "meter",
            "meter_code",
            "title",
            "description",
            "category",
            "priority",
            "estimated_savings_kwh",
            "estimated_savings_cost",
            "rationale_metric",
            "is_applied",
            "created_at",
        ]
