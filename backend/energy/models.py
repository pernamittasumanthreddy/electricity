from django.conf import settings
from django.db import models


class EnergyMeter(models.Model):
    class MeterType(models.TextChoices):
        COMMERCIAL = "COMMERCIAL", "Commercial Building"
        INDUSTRIAL = "INDUSTRIAL", "Industrial / Lab"
        RESIDENTIAL = "RESIDENTIAL", "Residential Complex"
        MICROGRID = "MICROGRID", "Smart Microgrid"

    meter_code = models.CharField(max_length=64, unique=True, db_index=True)
    name = models.CharField(max_length=120)
    location = models.CharField(max_length=160, blank=True, default="Primary Grid Sector")
    meter_type = models.CharField(
        max_length=24,
        choices=MeterType.choices,
        default=MeterType.COMMERCIAL,
    )
    capacity_kw = models.FloatField(default=250.0)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="meters",
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["meter_code"]

    def __str__(self) -> str:
        return f"{self.meter_code} - {self.name}"


class EnergyConsumptionRecord(models.Model):
    meter = models.ForeignKey(
        EnergyMeter,
        on_delete=models.CASCADE,
        related_name="records",
    )
    timestamp = models.DateTimeField(db_index=True)
    consumption_kwh = models.FloatField()
    temperature = models.FloatField(null=True, blank=True)
    humidity = models.FloatField(null=True, blank=True)
    day_of_week = models.PositiveSmallIntegerField(default=0)
    is_weekend = models.BooleanField(default=False)
    dataset_source = models.CharField(max_length=160, blank=True, default="system")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["timestamp"]
        unique_together = [("meter", "timestamp")]
        indexes = [
            models.Index(fields=["meter", "timestamp"]),
            models.Index(fields=["timestamp"]),
        ]

    def __str__(self) -> str:
        return f"{self.meter.meter_code} @ {self.timestamp}: {self.consumption_kwh} kWh"


class ElectricityTariff(models.Model):
    name = models.CharField(max_length=120)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="tariffs",
        null=True,
        blank=True,
    )
    currency = models.CharField(max_length=10, default="USD")
    currency_symbol = models.CharField(max_length=6, default="$")
    flat_rate_per_kwh = models.FloatField(default=0.14)
    peak_rate_per_kwh = models.FloatField(default=0.22)
    off_peak_rate_per_kwh = models.FloatField(default=0.09)
    peak_start_hour = models.PositiveSmallIntegerField(default=17)
    peak_end_hour = models.PositiveSmallIntegerField(default=21)
    use_time_of_use = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_default", "-updated_at"]

    def rate_for_hour(self, hour: int) -> float:
        if not self.use_time_of_use:
            return float(self.flat_rate_per_kwh)
        if self.peak_start_hour <= hour <= self.peak_end_hour:
            return float(self.peak_rate_per_kwh)
        return float(self.off_peak_rate_per_kwh)

    def __str__(self) -> str:
        return f"{self.name} ({self.currency_symbol}{self.flat_rate_per_kwh}/kWh)"
