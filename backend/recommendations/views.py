from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from energy.models import EnergyMeter
from .engine import generate_recommendations_for_meter
from .models import EnergyRecommendation
from .serializers import EnergyRecommendationSerializer


class RecommendationListView(generics.ListAPIView):
    serializer_class = EnergyRecommendationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = EnergyRecommendation.objects.select_related("meter").all()
        meter_id = self.request.query_params.get("meter_id")
        if meter_id:
            qs = qs.filter(meter_id=meter_id)
        return qs


class GenerateRecommendationsView(APIView):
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

        all_recs = []
        for m in meters:
            all_recs.extend(generate_recommendations_for_meter(m, user=request.user))

        return Response(
            {
                "detail": f"Generated {len(all_recs)} data-driven recommendations.",
                "recommendations": EnergyRecommendationSerializer(all_recs, many=True).data,
            }
        )


class ToggleRecommendationAppliedView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk: int):
        rec = EnergyRecommendation.objects.filter(pk=pk).first()
        if not rec:
            return Response({"detail": "Recommendation not found."}, status=status.HTTP_404_NOT_FOUND)
        rec.is_applied = not rec.is_applied
        rec.save(update_fields=["is_applied"])
        return Response(EnergyRecommendationSerializer(rec).data)
