from django.urls import path
from .views import (
    ConsumptionRecordListView,
    CostEstimationView,
    EnergyMeterListCreateView,
    TariffDetailView,
    TariffListCreateView,
)

urlpatterns = [
    path("meters/", EnergyMeterListCreateView.as_view(), name="meters-list-create"),
    path("records/", ConsumptionRecordListView.as_view(), name="consumption-records"),
    path("tariffs/", TariffListCreateView.as_view(), name="tariffs-list-create"),
    path("tariffs/<int:pk>/", TariffDetailView.as_view(), name="tariff-detail"),
    path("cost-estimate/", CostEstimationView.as_view(), name="cost-estimate"),
]
