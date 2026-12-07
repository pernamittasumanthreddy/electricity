from django.urls import path
from .views import AnomalyListView, ResolveAnomalyView, RunAnomalyScanView

urlpatterns = [
    path("", AnomalyListView.as_view(), name="anomalies-list"),
    path("scan/", RunAnomalyScanView.as_view(), name="anomalies-scan"),
    path("<int:pk>/resolve/", ResolveAnomalyView.as_view(), name="anomaly-resolve"),
]
