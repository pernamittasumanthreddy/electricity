from django.urls import path
from .views import (
    ActivateModelView,
    MLModelListView,
    PredictionBatchDetailView,
    PredictionHistoryListView,
    RunPredictionView,
    TrainModelsView,
)

urlpatterns = [
    path("models/", MLModelListView.as_view(), name="ml-models-list"),
    path("train/", TrainModelsView.as_view(), name="ml-train"),
    path("models/<int:pk>/activate/", ActivateModelView.as_view(), name="ml-model-activate"),
    path("predict/", RunPredictionView.as_view(), name="ml-predict"),
    path("history/", PredictionHistoryListView.as_view(), name="prediction-history"),
    path("history/<int:pk>/", PredictionBatchDetailView.as_view(), name="prediction-detail"),
]
