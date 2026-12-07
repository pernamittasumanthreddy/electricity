from rest_framework import serializers
from .models import ElectricityTariff, EnergyConsumptionRecord, EnergyMeter


class EnergyMeterSerializer(serializers.ModelSerializer):
    record_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = EnergyMeter
        fields = [
            "id",
            "meter_code",
            "name",
            "location",
            "meter_type",
            "capacity_kw",
            "is_active",
            "created_at",
            "record_count",
        ]


class EnergyConsumptionRecordSerializer(serializers.ModelSerializer):
    meter_code = serializers.CharField(source="meter.meter_code", read_only=True)

    class Meta:
        model = EnergyConsumptionRecord
        fields = [
            "id",
            "meter",
            "meter_code",
            "timestamp",
            "consumption_kwh",
            "temperature",
            "humidity",
            "day_of_week",
            "is_weekend",
            "dataset_source",
        ]


class ElectricityTariffSerializer(serializers.ModelSerializer):
    class Meta:
        model = ElectricityTariff
        fields = [
            "id",
            "name",
            "currency",
            "currency_symbol",
            "flat_rate_per_kwh",
            "peak_rate_per_kwh",
            "off_peak_rate_per_kwh",
            "peak_start_hour",
            "peak_end_hour",
            "use_time_of_use",
            "is_default",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_at"]

    def validate(self, attrs):
        for field in ("flat_rate_per_kwh", "peak_rate_per_kwh", "off_peak_rate_per_kwh"):
            if field in attrs and attrs[field] < 0:
                raise serializers.ValidationError({field: "Tariff rate cannot be negative."})
        start_h = attrs.get("peak_start_hour", getattr(self.instance, "peak_start_hour", 17))
        end_h = attrs.get("peak_end_hour", getattr(self.instance, "peak_end_hour", 21))
        if not (0 <= start_h <= 23 and 0 <= end_h <= 23):
            raise serializers.ValidationError("Peak hours must be between 0 and 23.")
        return attrs
