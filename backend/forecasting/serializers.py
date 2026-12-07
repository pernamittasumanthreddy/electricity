from pathlib import Path
import joblib
from rest_framework import serializers
from ml_engine.evaluation.metrics import extract_feature_importances
from .models import MLModel, ModelEvaluationResult, PredictionBatch, PredictionRecord


class ModelEvaluationSerializer(serializers.ModelSerializer):
    class Meta:
        model = ModelEvaluationResult
        fields = [
            "mae",
            "rmse",
            "r2_score",
            "mape",
            "cv_rmse",
            "residual_std",
            "actual_vs_predicted",
            "evaluated_at",
        ]


class MLModelSerializer(serializers.ModelSerializer):
    evaluation = ModelEvaluationSerializer(read_only=True)
    meter_code = serializers.CharField(source="meter.meter_code", read_only=True)
    feature_importances = serializers.SerializerMethodField()

    class Meta:
        model = MLModel
        fields = [
            "id",
            "name",
            "model_key",
            "meter",
            "meter_code",
            "version",
            "is_active",
            "is_best",
            "status",
            "training_seconds",
            "train_rows",
            "test_rows",
            "created_at",
            "evaluation",
            "feature_importances",
        ]

    def get_feature_importances(self, obj: MLModel) -> list[dict]:
        path = Path(obj.artifact_path) if obj.artifact_path else None
        if not path or not path.exists():
            return []
        try:
            payload = joblib.load(path)
            if payload.get("feature_importances"):
                return payload["feature_importances"]
            return extract_feature_importances(
                payload["model"], payload.get("feature_columns", [])
            )
        except Exception:
            return []


class PredictionRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = PredictionRecord
        fields = [
            "id",
            "timestamp",
            "predicted_kwh",
            "lower_bound_kwh",
            "upper_bound_kwh",
            "estimated_cost",
            "is_peak_hour",
        ]


class PredictionBatchSerializer(serializers.ModelSerializer):
    meter_code = serializers.CharField(source="meter.meter_code", read_only=True)
    model_name = serializers.CharField(source="ml_model.name", read_only=True)
    records = PredictionRecordSerializer(many=True, read_only=True)

    class Meta:
        model = PredictionBatch
        fields = [
            "id",
            "meter",
            "meter_code",
            "ml_model",
            "model_name",
            "horizon",
            "total_predicted_kwh",
            "estimated_cost",
            "tariff_rate_used",
            "currency_symbol",
            "peak_predicted_kwh",
            "peak_timestamp",
            "created_at",
            "records",
        ]


class PredictionBatchSummarySerializer(serializers.ModelSerializer):
    meter_code = serializers.CharField(source="meter.meter_code", read_only=True)
    model_name = serializers.CharField(source="ml_model.name", read_only=True)

    class Meta:
        model = PredictionBatch
        fields = [
            "id",
            "meter",
            "meter_code",
            "model_name",
            "horizon",
            "total_predicted_kwh",
            "estimated_cost",
            "currency_symbol",
            "peak_predicted_kwh",
            "peak_timestamp",
            "created_at",
        ]
