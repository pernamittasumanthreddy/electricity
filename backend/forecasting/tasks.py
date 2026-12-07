from celery import shared_task
from django.contrib.auth import get_user_model

from energy.models import EnergyMeter
from .services import run_training_for_meter


@shared_task(name="forecasting.train_meter_models")
def train_meter_models_task(meter_id: int, model_keys: list[str] | None = None, user_id: int | None = None) -> dict:
    """Background Celery task to train and evaluate forecasting models for a meter."""
    meter = EnergyMeter.objects.get(pk=meter_id)
    user = get_user_model().objects.filter(pk=user_id).first() if user_id else None
    result = run_training_for_meter(meter=meter, model_keys=model_keys, user=user)
    best = result["best_model"]
    return {
        "meter_code": meter.meter_code,
        "best_model_id": best.id,
        "best_model_name": best.name,
        "rmse": best.evaluation.rmse,
    }
