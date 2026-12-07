from pathlib import Path
from datetime import datetime, timezone
import pandas as pd
from django.conf import settings
from django.db import transaction
from django.utils import timezone as dj_timezone

from accounts.models import UserNotification
from energy.models import EnergyConsumptionRecord, EnergyMeter
from energy.services import estimate_cost_for_kwh, get_active_tariff
from ml_engine.prediction.forecaster import forecast_future_consumption
from ml_engine.training.pipeline import DEFAULT_MODEL_KEYS, train_and_evaluate_models
from .models import MLModel, ModelEvaluationResult, PredictionBatch, PredictionRecord


def _to_aware(ts_str: str):
    dt = pd.Timestamp(ts_str).to_pydatetime()
    if dj_timezone.is_naive(dt):
        return dj_timezone.make_aware(dt, dj_timezone.get_default_timezone())
    return dt


def run_training_for_meter(
    meter: EnergyMeter,
    model_keys: list[str] | None = None,
    user=None,
) -> dict:
    """Train & evaluate ML models on real DB consumption records for a meter."""
    qs = EnergyConsumptionRecord.objects.filter(meter=meter).order_by("timestamp")
    rows = list(
        qs.values("timestamp", "consumption_kwh", "temperature", "humidity")
    )
    if len(rows) < 24:
        raise ValueError(
            f"Meter {meter.meter_code} has only {len(rows)} records. At least 24 hourly records are required to train."
        )

    df = pd.DataFrame(rows)
    df["timestamp"] = pd.to_datetime(df["timestamp"]).dt.tz_localize(None)

    save_dir = Path(settings.ML_MODELS_DIR)
    prep_report, outputs = train_and_evaluate_models(
        raw_df=df,
        save_dir=save_dir,
        model_keys=model_keys or DEFAULT_MODEL_KEYS,
        test_ratio=0.2,
        meter_tag=meter.meter_code.lower(),
    )

    version_tag = f"v{datetime.now(timezone.utc).strftime('%Y%m%d.%H%M%S')}"
    created_models = []

    with transaction.atomic():
        MLModel.objects.filter(meter=meter).update(is_active=False, is_best=False)

        for out in outputs:
            ml_obj = MLModel.objects.create(
                name=out.display_name,
                model_key=out.model_key,
                meter=meter,
                version=version_tag,
                artifact_path=out.artifact_path,
                is_active=out.is_best,
                is_best=out.is_best,
                status=MLModel.Status.READY,
                training_seconds=out.training_seconds,
                train_rows=prep_report.cleaned_rows - len(out.actual_vs_predicted),
                test_rows=len(out.actual_vs_predicted),
                created_by=user if (user and getattr(user, "is_authenticated", False)) else None,
            )
            ModelEvaluationResult.objects.create(
                ml_model=ml_obj,
                mae=out.metrics["mae"],
                rmse=out.metrics["rmse"],
                r2_score=out.metrics["r2_score"],
                mape=out.metrics["mape"],
                cv_rmse=out.cv_rmse,
                residual_std=out.metrics["residual_std"],
                plot_path=out.plot_path,
                actual_vs_predicted=out.actual_vs_predicted,
            )
            created_models.append(ml_obj)

    best_model = next((m for m in created_models if m.is_best), created_models[0])
    if user and getattr(user, "is_authenticated", False):
        UserNotification.objects.create(
            user=user,
            title=f"ML Training Complete ({meter.meter_code})",
            message=f"Selected {best_model.name} (RMSE={best_model.evaluation.rmse:.2f} kWh, R²={best_model.evaluation.r2_score:.3f}).",
            level=UserNotification.Level.SUCCESS,
            category="ML_TRAINING",
        )

    return {
        "preprocessing": prep_report.to_dict(),
        "models": created_models,
        "best_model": best_model,
    }


def generate_prediction_batch(
    meter: EnergyMeter,
    horizon: str = "24h",
    ml_model: MLModel | None = None,
    user=None,
) -> PredictionBatch:
    """Execute real trained Joblib model forecast and persist PredictionBatch + PredictionRecords."""
    model_obj = (
        ml_model
        or MLModel.objects.filter(meter=meter, is_active=True, status=MLModel.Status.READY).first()
        or MLModel.objects.filter(meter=meter, status=MLModel.Status.READY).first()
    )
    if not model_obj:
        training_res = run_training_for_meter(meter=meter, user=user)
        model_obj = training_res["best_model"]

    history_rows = list(
        EnergyConsumptionRecord.objects.filter(meter=meter)
        .order_by("-timestamp")[: 24 * 21]
        .values("timestamp", "consumption_kwh", "temperature", "humidity")
    )
    if not history_rows:
        raise ValueError(f"No historical records found for meter {meter.meter_code}.")

    hist_df = pd.DataFrame(history_rows)
    hist_df["timestamp"] = pd.to_datetime(hist_df["timestamp"]).dt.tz_localize(None)
    hist_df = hist_df.sort_values("timestamp")

    preds = forecast_future_consumption(
        artifact_path=model_obj.artifact_path,
        history_df=hist_df,
        horizon=horizon,
    )

    tariff = get_active_tariff(user)
    total_kwh = sum(p["predicted_kwh"] for p in preds)
    total_cost = 0.0
    peak_row = max(preds, key=lambda p: p["predicted_kwh"])

    with transaction.atomic():
        batch = PredictionBatch.objects.create(
            meter=meter,
            ml_model=model_obj,
            requested_by=user if (user and getattr(user, "is_authenticated", False)) else None,
            horizon=horizon,
            total_predicted_kwh=round(total_kwh, 2),
            estimated_cost=0.0,
            tariff_rate_used=tariff.flat_rate_per_kwh,
            currency_symbol=tariff.currency_symbol,
            peak_predicted_kwh=peak_row["predicted_kwh"],
            peak_timestamp=_to_aware(peak_row["timestamp"]),
        )

        rec_objs = []
        for p in preds:
            aware_ts = _to_aware(p["timestamp"])
            row_cost = estimate_cost_for_kwh(p["predicted_kwh"], tariff, aware_ts.hour)
            total_cost += row_cost
            rec_objs.append(
                PredictionRecord(
                    batch=batch,
                    timestamp=aware_ts,
                    predicted_kwh=p["predicted_kwh"],
                    lower_bound_kwh=p["lower_bound_kwh"],
                    upper_bound_kwh=p["upper_bound_kwh"],
                    estimated_cost=row_cost,
                    is_peak_hour=p["is_peak_hour"],
                )
            )
        PredictionRecord.objects.bulk_create(rec_objs, batch_size=1000)
        batch.estimated_cost = round(total_cost, 2)
        batch.save(update_fields=["estimated_cost"])

    return batch
