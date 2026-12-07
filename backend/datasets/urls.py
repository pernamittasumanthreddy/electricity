from django.urls import path
from .views import (
    DatasetDeleteView,
    DatasetListView,
    DatasetPreviewView,
    DatasetUploadView,
)

urlpatterns = [
    path("", DatasetListView.as_view(), name="datasets-list"),
    path("upload/", DatasetUploadView.as_view(), name="datasets-upload"),
    path("<int:pk>/preview/", DatasetPreviewView.as_view(), name="datasets-preview"),
    path("<int:pk>/", DatasetDeleteView.as_view(), name="datasets-delete"),
]
