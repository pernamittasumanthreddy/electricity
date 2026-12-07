from django.conf import settings
from django.db import models
from energy.models import EnergyMeter


class MLModel(models.Model):
    class Status(models.TextChoices):
        TRAINING = "TRAINING", "Training"
        READY = "READY", "Ready"
        FAILED = "FAILED", "Failed"

    name = models.CharField(max_length=140)
    model_key = models.CharField(max_length=50, db_index=True)
    meter = models.ForeignKey(
        EnergyMeter,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="ml_models",
    )
    version = models.CharField(max_length=40, default="v1.0")
    artifact_path = models.CharField(max_length=400)
    is_active = models.BooleanField(default=False, db_index=True)
    is_best = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.READY)
    training_seconds = models.FloatField(default=0.0)
    train_rows = models.IntegerField(default=0)
    test_rows = models.IntegerField(default=0)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="trained_models",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_active", "-created_at"]

    def __str__(self) -> str:
        return f"{self.name} ({self.version})"


class ModelEvaluationResult(models.Model):
    ml_model = models.OneToOneField(
        MLModel,
        on_delete=models.CASCADE,
        related_name="evaluation",
    )
    mae = models.FloatField()
    rmse = models.FloatField()
    r2_score = models.FloatField()
    mape = models.FloatField(default=0.0)
    cv_rmse = models.FloatField(default=0.0)
    residual_std = models.FloatField(default=1.0)
    plot_path = models.CharField(max_length=400, blank=True, default="")
    actual_vs_predicted = models.JSONField(default=list, blank=True)
    evaluated_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["rmse"]

    def __str__(self) -> str:
        return f"Eval({self.ml_model.name}): RMSE={self.rmse:.3f}, R2={self.r2_score:.3f}"


class PredictionBatch(models.Model):
    class Horizon(models.TextChoices):
        H24 = "24h", "Next 24 Hours"
        D7 = "7d", "Next 7 Days"
        D30 = "30d", "Next 30 Days"

    meter = models.ForeignKey(
        EnergyMeter,
        on_delete=models.CASCADE,
        related_name="prediction_batches",
    )
    ml_model = models.ForeignKey(
        MLModel,
        on_delete=models.SET_NULL,
        null=True,
        related_name="prediction_batches",
    )
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="prediction_batches",
    )
    horizon = models.CharField(max_length=10, choices=Horizon.choices, default=Horizon.H24)
    total_predicted_kwh = models.FloatField(default=0.0)
    estimated_cost = models.FloatField(default=0.0)
    tariff_rate_used = models.FloatField(default=0.14)
    currency_symbol = models.CharField(max_length=6, default="$")
    peak_predicted_kwh = models.FloatField(default=0.0)
    peak_timestamp = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.meter.meter_code} [{self.horizon}] = {self.total_predicted_kwh:.1f} kWh"


class PredictionRecord(models.Model):
    batch = models.ForeignKey(
        PredictionBatch,
        on_delete=models.CASCADE,
        related_name="records",
    )
    timestamp = models.DateTimeField(db_index=True)
    predicted_kwh = models.FloatField()
    lower_bound_kwh = models.FloatField(default=0.0)
    upper_bound_kwh = models.FloatField(default=0.0)
    estimated_cost = models.FloatField(default=0.0)
    is_peak_hour = models.BooleanField(default=False)

    class Meta:
        ordering = ["timestamp"]
        indexes = [
            models.Index(fields=["batch", "timestamp"]),
        ]
