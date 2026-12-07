from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAnalystOrAdmin
from energy.models import EnergyConsumptionRecord, EnergyMeter
from .models import MLModel, PredictionBatch
from .serializers import (
    MLModelSerializer,
    PredictionBatchSerializer,
    PredictionBatchSummarySerializer,
)
from .services import generate_prediction_batch, run_training_for_meter


class MLModelListView(generics.ListAPIView):
    serializer_class = MLModelSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = MLModel.objects.select_related("meter", "evaluation").all()
        meter_id = self.request.query_params.get("meter_id")
        if meter_id:
            qs = qs.filter(meter_id=meter_id)
        return qs


class TrainModelsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        meter_id = request.data.get("meter_id")
        model_keys = request.data.get("model_keys")
        meter = (
            EnergyMeter.objects.filter(pk=meter_id).first()
            if meter_id
            else EnergyMeter.objects.first()
        )
        if not meter:
            return Response({"detail": "No energy meter found."}, status=status.HTTP_404_NOT_FOUND)

        try:
            result = run_training_for_meter(meter=meter, model_keys=model_keys, user=request.user)
            return Response(
                {
                    "detail": "Models trained and evaluated on chronological unseen test split.",
                    "preprocessing": result["preprocessing"],
                    "best_model_id": result["best_model"].id,
                    "models": MLModelSerializer(result["models"], many=True).data,
                },
                status=status.HTTP_201_CREATED,
            )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class ActivateModelView(APIView):
    permission_classes = [IsAnalystOrAdmin]

    def post(self, request, pk: int):
        model_obj = MLModel.objects.filter(pk=pk).first()
        if not model_obj:
            return Response({"detail": "ML model not found."}, status=status.HTTP_404_NOT_FOUND)
        MLModel.objects.filter(meter=model_obj.meter).update(is_active=False)
        model_obj.is_active = True
        model_obj.save(update_fields=["is_active"])
        return Response(MLModelSerializer(model_obj).data)


class RunPredictionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        meter_id = request.data.get("meter_id")
        horizon = request.data.get("horizon", "24h")
        model_id = request.data.get("model_id")

        if horizon not in ("24h", "7d", "30d"):
            return Response(
                {"detail": "horizon must be one of '24h', '7d', or '30d'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        meter = (
            EnergyMeter.objects.filter(pk=meter_id).first()
            if meter_id
            else EnergyMeter.objects.first()
        )
        if not meter:
            return Response({"detail": "No energy meter available."}, status=status.HTTP_404_NOT_FOUND)

        ml_model = MLModel.objects.filter(pk=model_id).first() if model_id else None

        try:
            batch = generate_prediction_batch(
                meter=meter,
                horizon=horizon,
                ml_model=ml_model,
                user=request.user,
            )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        # Include recent actual historical records so the chart clearly separates actual vs forecast
        history_hours = 48 if horizon == "24h" else (24 * 7 if horizon == "7d" else 24 * 14)
        actual_qs = list(
            EnergyConsumptionRecord.objects.filter(meter=meter)
            .order_by("-timestamp")[:history_hours]
            .values("timestamp", "consumption_kwh")
        )
        actual_qs.reverse()

        data = PredictionBatchSerializer(batch).data
        data["historical_actuals"] = [
            {
                "timestamp": r["timestamp"].isoformat(),
                "actual_kwh": round(float(r["consumption_kwh"]), 3),
            }
            for r in actual_qs
        ]
        return Response(data, status=status.HTTP_201_CREATED)


class PredictionHistoryListView(generics.ListAPIView):
    serializer_class = PredictionBatchSummarySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = PredictionBatch.objects.select_related("meter", "ml_model").all()
        meter_id = self.request.query_params.get("meter_id")
        if meter_id:
            qs = qs.filter(meter_id=meter_id)
        return qs


class PredictionBatchDetailView(generics.RetrieveAPIView):
    serializer_class = PredictionBatchSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = PredictionBatch.objects.select_related("meter", "ml_model").prefetch_related("records").all()
