from django.urls import path
from .views import ExportCSVReportView, ExportPDFReportView

urlpatterns = [
    path("export/csv/", ExportCSVReportView.as_view(), name="report-export-csv"),
    path("export/pdf/", ExportPDFReportView.as_view(), name="report-export-pdf"),
]
