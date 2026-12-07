import pandas as pd
from django.db import transaction
from django.utils import timezone as dj_timezone

from accounts.models import UserNotification
from energy.models import EnergyConsumptionRecord, EnergyMeter
from ml_engine.prediction.anomaly import detect_consumption_anomalies
from .models import AnomalyRecord


def _to_aware(ts_str: str):
    dt = pd.Timestamp(ts_str).to_pydatetime()
    if dj_timezone.is_naive(dt):
        return dj_timezone.make_aware(dt, dj_timezone.get_default_timezone())
    return dt


def run_anomaly_scan_for_meter(meter: EnergyMeter, user=None) -> list[AnomalyRecord]:
    """Run Isolation Forest anomaly detection on a meter's historical records."""
    rows = list(
        EnergyConsumptionRecord.objects.filter(meter=meter)
        .order_by("timestamp")
        .values("timestamp", "consumption_kwh", "temperature")
    )
    if len(rows) < 24:
        return []

    df = pd.DataFrame(rows)
    df["timestamp"] = pd.to_datetime(df["timestamp"]).dt.tz_localize(None)
    detected = detect_consumption_anomalies(df)

    saved: list[AnomalyRecord] = []
    with transaction.atomic():
        for item in detected:
            aware_ts = _to_aware(item["timestamp"])
            obj, _ = AnomalyRecord.objects.update_or_create(
                meter=meter,
                timestamp=aware_ts,
                defaults={
                    "consumption_kwh": item["consumption_kwh"],
                    "expected_min_kwh": item["expected_min_kwh"],
                    "expected_max_kwh": item["expected_max_kwh"],
                    "anomaly_score": item["anomaly_score"],
                    "severity": item["severity"],
                    "category": item["category"],
                    "explanation": item["explanation"],
                },
            )
            saved.append(obj)

    high_count = sum(1 for a in saved if a.severity in ("HIGH", "CRITICAL"))
    if high_count > 0 and user and getattr(user, "is_authenticated", False):
        UserNotification.objects.create(
            user=user,
            title=f"{high_count} High-Severity Anomalies Detected ({meter.meter_code})",
            message="Isolation Forest identified abnormal load deviations outside contextual hourly baselines.",
            level=UserNotification.Level.WARNING,
            category="ANOMALY",
        )
    return saved
