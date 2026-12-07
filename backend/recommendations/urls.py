from django.urls import path
from .views import (
    GenerateRecommendationsView,
    RecommendationListView,
    ToggleRecommendationAppliedView,
)

urlpatterns = [
    path("", RecommendationListView.as_view(), name="recommendations-list"),
    path("generate/", GenerateRecommendationsView.as_view(), name="recommendations-generate"),
    path("<int:pk>/toggle/", ToggleRecommendationAppliedView.as_view(), name="recommendation-toggle"),
]
