from __future__ import annotations

import pandas as pd
from django.db import transaction
from django.utils import timezone as dj_timezone
from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import UserNotification
from accounts.permissions import IsAnalystOrAdmin
from energy.models import EnergyConsumptionRecord, EnergyMeter
from ml_engine.preprocessing.cleaner import clean_energy_dataframe
from .models import UploadedDataset
from .serializers import UploadedDatasetSerializer


def _make_aware(ts):
    dt = pd.Timestamp(ts).to_pydatetime()
    if dj_timezone.is_naive(dt):
        return dj_timezone.make_aware(dt, dj_timezone.get_default_timezone())
    return dt


def ingest_dataframe_for_meter(
    df: pd.DataFrame,
    default_meter: EnergyMeter,
    source_name: str,
) -> tuple[dict, int]:
    """Clean dataframe via ML preprocessing module and upsert EnergyConsumptionRecords."""
    cleaned_df, report = clean_energy_dataframe(df)

    has_meter_col = "meter_id" in cleaned_df.columns
    created_or_updated = 0

    with transaction.atomic():
        if has_meter_col:
            groups = cleaned_df.groupby("meter_id")
        else:
            groups = [(default_meter.meter_code, cleaned_df)]

        for meter_code, group_df in groups:
            code = str(meter_code).strip() or default_meter.meter_code
            meter_obj, _ = EnergyMeter.objects.get_or_create(
                meter_code=code,
                defaults={
                    "name": f"Smart Meter {code}",
                    "location": "Uploaded Facility Sector",
                },
            )
            records_to_create = []
            timestamps_in_group = []
            for _, row in group_df.iterrows():
                aware_ts = _make_aware(row["timestamp"])
                timestamps_in_group.append(aware_ts)
                records_to_create.append(
                    EnergyConsumptionRecord(
                        meter=meter_obj,
                        timestamp=aware_ts,
                        consumption_kwh=float(row["consumption_kwh"]),
                        temperature=float(row["temperature"]) if pd.notna(row.get("temperature")) else None,
                        humidity=float(row["humidity"]) if pd.notna(row.get("humidity")) else None,
                        day_of_week=int(pd.Timestamp(row["timestamp"]).dayofweek),
                        is_weekend=bool(pd.Timestamp(row["timestamp"]).dayofweek >= 5),
                        dataset_source=source_name,
                    )
                )

            # Remove overlapping timestamps for idempotent clean ingestion
            EnergyConsumptionRecord.objects.filter(
                meter=meter_obj,
                timestamp__in=timestamps_in_group,
            ).delete()
            EnergyConsumptionRecord.objects.bulk_create(records_to_create, batch_size=1000)
            created_or_updated += len(records_to_create)

    return report.to_dict(), created_or_updated


class DatasetListView(generics.ListAPIView):
    serializer_class = UploadedDatasetSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = UploadedDataset.objects.select_related("uploaded_by", "meter").all()


class DatasetUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        uploaded_file = request.FILES.get("file")
        if not uploaded_file:
            return Response({"detail": "CSV file is required under field 'file'."}, status=status.HTTP_400_BAD_REQUEST)

        if not uploaded_file.name.lower().endswith(".csv"):
            return Response({"detail": "Only .csv dataset files are supported."}, status=status.HTTP_400_BAD_REQUEST)

        if uploaded_file.size > 20 * 1024 * 1024:
            return Response({"detail": "CSV file exceeds 20MB limit."}, status=status.HTTP_400_BAD_REQUEST)

        name = (request.data.get("name") or uploaded_file.name).strip()
        meter_id = request.data.get("meter_id")
        if meter_id:
            meter = EnergyMeter.objects.filter(pk=meter_id).first()
            if not meter:
                return Response({"detail": "Selected meter not found."}, status=status.HTTP_404_NOT_FOUND)
        else:
            meter, _ = EnergyMeter.objects.get_or_create(
                meter_code="MTR-HQ-01",
                defaults={"name": "HQ Main Smart Grid Meter", "location": "Sector A"},
            )

        dataset = UploadedDataset.objects.create(
            name=name,
            file=uploaded_file,
            uploaded_by=request.user,
            meter=meter,
            status=UploadedDataset.Status.PROCESSING,
        )

        try:
            dataset.file.open("rb")
            raw_df = pd.read_csv(dataset.file)
            dataset.file.close()

            report_dict, ingested_count = ingest_dataframe_for_meter(raw_df, meter, name)
            dataset.status = UploadedDataset.Status.COMPLETED
            dataset.row_count = report_dict["raw_rows"]
            dataset.cleaned_rows = report_dict["cleaned_rows"]
            dataset.duplicates_removed = report_dict["duplicates_removed"]
            dataset.missing_filled = report_dict["missing_values_filled"]
            dataset.outlier_count = report_dict["outlier_count"]
            dataset.date_start = _make_aware(report_dict["date_start"])
            dataset.date_end = _make_aware(report_dict["date_end"])
            dataset.validation_summary = {**report_dict, "ingested_records": ingested_count}
            dataset.save()

            UserNotification.objects.create(
                user=request.user,
                title=f"Dataset '{name}' Ingested",
                message=f"Processed {ingested_count} cleaned hourly records ({report_dict['duplicates_removed']} duplicates removed).",
                level=UserNotification.Level.SUCCESS,
                category="DATASET",
            )
            return Response(UploadedDatasetSerializer(dataset).data, status=status.HTTP_201_CREATED)

        except Exception as exc:
            dataset.status = UploadedDataset.Status.FAILED
            dataset.error_message = str(exc)
            dataset.save()
            return Response(
                {"detail": f"Dataset ingestion failed: {exc}", "dataset": UploadedDatasetSerializer(dataset).data},
                status=status.HTTP_400_BAD_REQUEST,
            )


class DatasetPreviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk: int):
        dataset = UploadedDataset.objects.filter(pk=pk).first()
        if not dataset:
            return Response({"detail": "Dataset not found."}, status=status.HTTP_404_NOT_FOUND)
        try:
            dataset.file.open("rb")
            df = pd.read_csv(dataset.file, nrows=25)
            dataset.file.close()
            return Response(
                {
                    "columns": list(df.columns),
                    "rows": df.fillna("").to_dict(orient="records"),
                    "summary": dataset.validation_summary,
                }
            )
        except Exception as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class DatasetDeleteView(generics.DestroyAPIView):
    permission_classes = [IsAnalystOrAdmin]
    queryset = UploadedDataset.objects.all()
