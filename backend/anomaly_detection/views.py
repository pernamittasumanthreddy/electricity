from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from energy.models import EnergyMeter
from .models import AnomalyRecord
from .serializers import AnomalyRecordSerializer
from .services import run_anomaly_scan_for_meter


class AnomalyListView(generics.ListAPIView):
    serializer_class = AnomalyRecordSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = AnomalyRecord.objects.select_related("meter").all()
        meter_id = self.request.query_params.get("meter_id")
        severity = self.request.query_params.get("severity")
        resolved = self.request.query_params.get("is_resolved")
        if meter_id:
            qs = qs.filter(meter_id=meter_id)
        if severity:
            qs = qs.filter(severity=severity)
        if resolved in ("true", "false"):
            qs = qs.filter(is_resolved=(resolved == "true"))
        return qs


class RunAnomalyScanView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        meter_id = request.data.get("meter_id")
        meters = (
            EnergyMeter.objects.filter(pk=meter_id)
            if meter_id
            else EnergyMeter.objects.all()
        )
        if not meters.exists():
            return Response({"detail": "No meters found."}, status=status.HTTP_404_NOT_FOUND)

        total_detected = []
        for meter in meters:
            detected = run_anomaly_scan_for_meter(meter, user=request.user)
            total_detected.extend(detected)

        return Response(
            {
                "detail": f"Isolation Forest scan completed. {len(total_detected)} contextual anomalies recorded.",
                "count": len(total_detected),
                "anomalies": AnomalyRecordSerializer(total_detected[:50], many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class ResolveAnomalyView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk: int):
        anomaly = AnomalyRecord.objects.filter(pk=pk).first()
        if not anomaly:
            return Response({"detail": "Anomaly record not found."}, status=status.HTTP_404_NOT_FOUND)
        anomaly.is_resolved = True
        anomaly.resolved_by = request.user
        anomaly.save(update_fields=["is_resolved", "resolved_by"])
        return Response(AnomalyRecordSerializer(anomaly).data)
