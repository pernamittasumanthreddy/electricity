from django.db.models import Count, Q
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole, IsAnalystOrAdmin
from .models import ElectricityTariff, EnergyConsumptionRecord, EnergyMeter
from .serializers import (
    ElectricityTariffSerializer,
    EnergyConsumptionRecordSerializer,
    EnergyMeterSerializer,
)
from .services import estimate_cost_for_kwh, get_active_tariff


class EnergyMeterListCreateView(generics.ListCreateAPIView):
    serializer_class = EnergyMeterSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAnalystOrAdmin()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        return EnergyMeter.objects.annotate(record_count=Count("records")).order_by("meter_code")

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class ConsumptionRecordListView(generics.ListAPIView):
    serializer_class = EnergyConsumptionRecordSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = EnergyConsumptionRecord.objects.select_related("meter").order_by("-timestamp")
        meter_id = self.request.query_params.get("meter_id")
        start_date = self.request.query_params.get("start_date")
        end_date = self.request.query_params.get("end_date")
        if meter_id:
            qs = qs.filter(meter_id=meter_id)
        if start_date:
            qs = qs.filter(timestamp__gte=start_date)
        if end_date:
            qs = qs.filter(timestamp__lte=end_date)
        return qs


class TariffListCreateView(generics.ListCreateAPIView):
    serializer_class = ElectricityTariffSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ElectricityTariff.objects.filter(
            Q(user=self.request.user) | Q(user__isnull=True)
        )

    def perform_create(self, serializer):
        is_default = serializer.validated_data.get("is_default", False)
        if is_default:
            ElectricityTariff.objects.filter(user=self.request.user).update(is_default=False)
        serializer.save(user=self.request.user)


class TariffDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ElectricityTariffSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role == "ADMIN" or self.request.user.is_superuser:
            return ElectricityTariff.objects.all()
        return ElectricityTariff.objects.filter(Q(user=self.request.user) | Q(user__isnull=True))

    def perform_update(self, serializer):
        is_default = serializer.validated_data.get("is_default", False)
        if is_default:
            ElectricityTariff.objects.filter(user=self.request.user).update(is_default=False)
        serializer.save()


class CostEstimationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        tariff = get_active_tariff(request.user)
        meter_id = request.query_params.get("meter_id")
        qs = EnergyConsumptionRecord.objects.all()
        if meter_id:
            qs = qs.filter(meter_id=meter_id)

        recent_30d = list(qs.order_by("-timestamp")[: 24 * 30])
        if not recent_30d:
            return Response(
                {
                    "tariff": ElectricityTariffSerializer(tariff).data,
                    "daily_kwh": 0.0,
                    "daily_cost": 0.0,
                    "weekly_cost": 0.0,
                    "monthly_cost": 0.0,
                    "flat_monthly_cost": 0.0,
                    "potential_savings_monthly": 0.0,
                }
            )

        # Compute actual hourly TOU cost vs flat cost
        total_kwh = sum(r.consumption_kwh for r in recent_30d)
        hours_count = len(recent_30d)
        days_count = max(hours_count / 24.0, 1.0)

        avg_daily_kwh = total_kwh / days_count
        tou_total = sum(
            estimate_cost_for_kwh(r.consumption_kwh, tariff, r.timestamp.hour)
            for r in recent_30d
        )
        daily_cost = tou_total / days_count
        weekly_cost = daily_cost * 7.0
        monthly_cost = daily_cost * 30.0
        flat_monthly_cost = avg_daily_kwh * 30.0 * tariff.flat_rate_per_kwh

        # Potential savings by shifting 25% of peak-hour load to off-peak hours
        peak_kwh = sum(
            r.consumption_kwh
            for r in recent_30d
            if tariff.peak_start_hour <= r.timestamp.hour <= tariff.peak_end_hour
        )
        rate_spread = max(tariff.peak_rate_per_kwh - tariff.off_peak_rate_per_kwh, 0.0)
        shiftable_monthly_kwh = (peak_kwh / days_count) * 30.0 * 0.25
        potential_savings_monthly = round(shiftable_monthly_kwh * rate_spread, 2)

        return Response(
            {
                "tariff": ElectricityTariffSerializer(tariff).data,
                "daily_kwh": round(avg_daily_kwh, 2),
                "daily_cost": round(daily_cost, 2),
                "weekly_cost": round(weekly_cost, 2),
                "monthly_cost": round(monthly_cost, 2),
                "annual_projected_cost": round(monthly_cost * 12.0, 2),
                "peak_kwh_share_pct": round((peak_kwh / max(total_kwh, 1e-3)) * 100.0, 1),
                "flat_monthly_cost": round(flat_monthly_cost, 2),
                "potential_savings_monthly": potential_savings_monthly,
            }
        )
