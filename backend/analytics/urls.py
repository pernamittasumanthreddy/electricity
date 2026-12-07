from django.urls import path
from .views import (
    AdminSummaryView,
    ConsumptionSeriesView,
    DashboardOverviewView,
    PeakAnalysisView,
    PublicLandingPreviewView,
)

urlpatterns = [
    path("overview/", DashboardOverviewView.as_view(), name="analytics-overview"),
    path("series/", ConsumptionSeriesView.as_view(), name="analytics-series"),
    path("peak-analysis/", PeakAnalysisView.as_view(), name="analytics-peak"),
    path("admin-summary/", AdminSummaryView.as_view(), name="analytics-admin-summary"),
    path("public-preview/", PublicLandingPreviewView.as_view(), name="analytics-public-preview"),
]
