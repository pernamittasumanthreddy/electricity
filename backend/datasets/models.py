from django.conf import settings
from django.db import models
from energy.models import EnergyMeter


class UploadedDataset(models.Model):
    class Status(models.TextChoices):
        PROCESSING = "PROCESSING", "Processing"
        COMPLETED = "COMPLETED", "Completed"
        FAILED = "FAILED", "Failed"

    name = models.CharField(max_length=160)
    file = models.FileField(upload_to="datasets/%Y/%m/")
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="uploaded_datasets",
    )
    meter = models.ForeignKey(
        EnergyMeter,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="datasets",
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PROCESSING)
    row_count = models.IntegerField(default=0)
    cleaned_rows = models.IntegerField(default=0)
    duplicates_removed = models.IntegerField(default=0)
    missing_filled = models.IntegerField(default=0)
    outlier_count = models.IntegerField(default=0)
    date_start = models.DateTimeField(null=True, blank=True)
    date_end = models.DateTimeField(null=True, blank=True)
    validation_summary = models.JSONField(default=dict, blank=True)
    error_message = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.name} ({self.status})"
