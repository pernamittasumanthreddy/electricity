from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.http import JsonResponse


def health_check(request):
    return JsonResponse({"status": "ok", "service": "smart-energy-consumption-prediction"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("accounts.urls")),
    path("api/energy/", include("energy.urls")),
    path("api/datasets/", include("datasets.urls")),
    path("api/forecasting/", include("forecasting.urls")),
    path("api/anomalies/", include("anomaly_detection.urls")),
    path("api/recommendations/", include("recommendations.urls")),
    path("api/analytics/", include("analytics.urls")),
    path("api/reports/", include("reports.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
