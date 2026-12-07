from celery import shared_task
from django.contrib.auth import get_user_model

from energy.models import EnergyMeter
from .services import run_anomaly_scan_for_meter


@shared_task(name="anomaly_detection.scan_meter_anomalies")
def scan_meter_anomalies_task(meter_id: int, user_id: int | None = None) -> dict:
    """Background Celery task to execute Isolation Forest anomaly detection."""
    meter = EnergyMeter.objects.get(pk=meter_id)
    user = get_user_model().objects.filter(pk=user_id).first() if user_id else None
    detected = run_anomaly_scan_for_meter(meter=meter, user=user)
    return {"meter_code": meter.meter_code, "anomalies_detected": len(detected)}
