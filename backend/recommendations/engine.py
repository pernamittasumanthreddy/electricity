import numpy as np
import pandas as pd
from django.db import transaction

from anomaly_detection.models import AnomalyRecord
from energy.models import EnergyConsumptionRecord, EnergyMeter
from energy.services import get_active_tariff
from .models import EnergyRecommendation


def generate_recommendations_for_meter(meter: EnergyMeter, user=None) -> list[EnergyRecommendation]:
    """Generate rule-based, data-grounded energy efficiency recommendations from actual records."""
    rows = list(
        EnergyConsumptionRecord.objects.filter(meter=meter)
        .order_by("-timestamp")[: 24 * 30]
        .values("timestamp", "consumption_kwh", "is_weekend")
    )
    if len(rows) < 24:
        return []

    df = pd.DataFrame(rows)
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    df["hour"] = df["timestamp"].dt.hour
    tariff = get_active_tariff(user)

    days_observed = max(len(df) / 24.0, 1.0)
    total_kwh = float(df["consumption_kwh"].sum())
    daily_avg_kwh = total_kwh / days_observed

    peak_mask = (df["hour"] >= tariff.peak_start_hour) & (df["hour"] <= tariff.peak_end_hour)
    peak_kwh = float(df.loc[peak_mask, "consumption_kwh"].sum())
    peak_share_pct = (peak_kwh / max(total_kwh, 1e-3)) * 100.0
    peak_hours_count = max(tariff.peak_end_hour - tariff.peak_start_hour + 1, 1)
    expected_uniform_pct = (peak_hours_count / 24.0) * 100.0

    night_df = df[(df["hour"] >= 0) & (df["hour"] <= 4)]
    day_df = df[(df["hour"] >= 9) & (df["hour"] <= 17)]
    night_mean = float(night_df["consumption_kwh"].mean()) if not night_df.empty else 0.0
    day_mean = float(day_df["consumption_kwh"].mean()) if not day_df.empty else 1.0
    night_ratio = night_mean / max(day_mean, 1e-3)

    weekday_mean = float(df.loc[~df["is_weekend"], "consumption_kwh"].mean()) if (~df["is_weekend"]).any() else 0.0
    weekend_mean = float(df.loc[df["is_weekend"], "consumption_kwh"].mean()) if df["is_weekend"].any() else 0.0

    unresolved_anomalies = AnomalyRecord.objects.filter(meter=meter, is_resolved=False).count()
    rate_spread = max(tariff.peak_rate_per_kwh - tariff.off_peak_rate_per_kwh, 0.05)

    recs_payload: list[dict] = []

    # 1. Peak Load Shifting
    if peak_share_pct >= expected_uniform_pct * 1.1:
        shift_kwh = (peak_kwh / days_observed) * 30.0 * 0.22
        savings_cost = shift_kwh * rate_spread
        recs_payload.append(
            {
                "title": f"Shift Flexible Loads Out of Peak Window ({tariff.peak_start_hour:02d}:00–{tariff.peak_end_hour:02d}:00)",
                "description": (
                    f"Peak hours account for {peak_share_pct:.1f}% of total electricity usage "
                    f"(vs {expected_uniform_pct:.1f}% uniform baseline). Rescheduling EV charging, HVAC pre-cooling, "
                    "and batch equipment to off-peak hours directly cuts peak tariff surcharges."
                ),
                "category": "PEAK_SHIFTING",
                "priority": EnergyRecommendation.Priority.HIGH,
                "estimated_savings_kwh": round(shift_kwh * 0.15, 1),
                "estimated_savings_cost": round(savings_cost, 2),
                "rationale_metric": f"Peak Share: {peak_share_pct:.1f}% | Peak Rate: {tariff.currency_symbol}{tariff.peak_rate_per_kwh:.2f}/kWh",
            }
        )

    # 2. Nighttime Phantom / Baseload Check
    if night_ratio > 0.62:
        excess_night_kwh = max((night_mean - 0.50 * day_mean), 1.0) * 5.0 * 30.0
        recs_payload.append(
            {
                "title": "Investigate Elevated Nighttime Baseload (00:00–05:00)",
                "description": (
                    f"Overnight average demand ({night_mean:.1f} kWh/h) is {night_ratio * 100:.0f}% of daytime operating load "
                    f"({day_mean:.1f} kWh/h). Audit continuously running chillers, lighting schedules, and standby servers."
                ),
                "category": "BASELOAD_AUDIT",
                "priority": EnergyRecommendation.Priority.HIGH if night_ratio > 0.78 else EnergyRecommendation.Priority.MEDIUM,
                "estimated_savings_kwh": round(excess_night_kwh, 1),
                "estimated_savings_cost": round(excess_night_kwh * tariff.off_peak_rate_per_kwh, 2),
                "rationale_metric": f"Night/Day Ratio: {night_ratio * 100:.1f}% ({night_mean:.1f} vs {day_mean:.1f} kWh/h)",
            }
        )

    # 3. Weekday vs Weekend Comparison
    if weekday_mean > 0 and weekend_mean > 0.78 * weekday_mean:
        weekend_savings = (weekend_mean - 0.65 * weekday_mean) * 24.0 * 8.0
        recs_payload.append(
            {
                "title": "Optimize Weekend HVAC & Lighting Setbacks",
                "description": (
                    f"Weekend consumption ({weekend_mean:.1f} kWh/h) remains at {(weekend_mean / weekday_mean) * 100:.0f}% of weekday levels "
                    f"({weekday_mean:.1f} kWh/h). Automated occupancy setbacks on Saturday and Sunday can reduce idle demand."
                ),
                "category": "SCHEDULE_OPTIMIZATION",
                "priority": EnergyRecommendation.Priority.MEDIUM,
                "estimated_savings_kwh": round(max(weekend_savings, 25.0), 1),
                "estimated_savings_cost": round(max(weekend_savings, 25.0) * tariff.flat_rate_per_kwh, 2),
                "rationale_metric": f"Weekend vs Weekday: {weekend_mean:.1f} vs {weekday_mean:.1f} kWh/h",
            }
        )

    # 4. Anomaly Investigation
    if unresolved_anomalies > 0:
        est_waste_kwh = daily_avg_kwh * 0.06 * 30.0
        recs_payload.append(
            {
                "title": f"Inspect {unresolved_anomalies} Unresolved Consumption Anomalies",
                "description": (
                    f"Isolation Forest flagged {unresolved_anomalies} abnormal demand events outside expected hourly ranges. "
                    "Resolving malfunctioning dampers, compressors, or unscheduled equipment cycles prevents recurring waste."
                ),
                "category": "ANOMALY_MITIGATION",
                "priority": EnergyRecommendation.Priority.HIGH,
                "estimated_savings_kwh": round(est_waste_kwh, 1),
                "estimated_savings_cost": round(est_waste_kwh * tariff.flat_rate_per_kwh, 2),
                "rationale_metric": f"Open Anomalies: {unresolved_anomalies}",
            }
        )

    # 5. Continuous Equipment Monitoring (always helpful if fewer than 3 generated)
    if len(recs_payload) < 3:
        eff_kwh = daily_avg_kwh * 30.0 * 0.05
        recs_payload.append(
            {
                "title": "Enable Automated Demand-Response Threshold Alerts",
                "description": (
                    f"Based on your 30-day average of {daily_avg_kwh:.1f} kWh/day, configuring automated peak alerts at "
                    f"{np.percentile(df['consumption_kwh'], 90):.1f} kWh/h helps cap monthly demand charges."
                ),
                "category": "DEMAND_CONTROL",
                "priority": EnergyRecommendation.Priority.LOW,
                "estimated_savings_kwh": round(eff_kwh, 1),
                "estimated_savings_cost": round(eff_kwh * tariff.flat_rate_per_kwh, 2),
                "rationale_metric": f"90th Percentile Load: {np.percentile(df['consumption_kwh'], 90):.1f} kWh/h",
            }
        )

    created: list[EnergyRecommendation] = []
    with transaction.atomic():
        EnergyRecommendation.objects.filter(meter=meter, is_applied=False).delete()
        for item in recs_payload:
            created.append(EnergyRecommendation.objects.create(meter=meter, **item))
    return created
