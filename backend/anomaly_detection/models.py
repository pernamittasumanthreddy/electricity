from django.conf import settings
from django.db import models
from energy.models import EnergyMeter


class AnomalyRecord(models.Model):
    class Severity(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"
        CRITICAL = "CRITICAL", "Critical"

    meter = models.ForeignKey(
        EnergyMeter,
        on_delete=models.CASCADE,
        related_name="anomalies",
    )
    timestamp = models.DateTimeField(db_index=True)
    consumption_kwh = models.FloatField()
    expected_min_kwh = models.FloatField()
    expected_max_kwh = models.FloatField()
    anomaly_score = models.FloatField(default=0.0)
    severity = models.CharField(max_length=16, choices=Severity.choices, default=Severity.MEDIUM)
    category = models.CharField(max_length=50, default="UNEXPECTED_SPIKE")
    explanation = models.TextField()
    is_resolved = models.BooleanField(default=False, db_index=True)
    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="resolved_anomalies",
    )
    detected_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-timestamp"]
        unique_together = [("meter", "timestamp")]

    def __str__(self) -> str:
        return f"[{self.severity}] {self.meter.meter_code} @ {self.timestamp}: {self.consumption_kwh} kWh"
