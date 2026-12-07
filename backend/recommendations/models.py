from django.db import models
from energy.models import EnergyMeter


class EnergyRecommendation(models.Model):
    class Priority(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"

    meter = models.ForeignKey(
        EnergyMeter,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="recommendations",
    )
    title = models.CharField(max_length=180)
    description = models.TextField()
    category = models.CharField(max_length=60, default="LOAD_SHIFTING")
    priority = models.CharField(max_length=16, choices=Priority.choices, default=Priority.MEDIUM)
    estimated_savings_kwh = models.FloatField(default=0.0)
    estimated_savings_cost = models.FloatField(default=0.0)
    rationale_metric = models.CharField(max_length=180, blank=True, default="")
    is_applied = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"[{self.priority}] {self.title}"
