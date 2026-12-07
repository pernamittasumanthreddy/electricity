import csv
import io
from datetime import datetime, timezone

from django.http import HttpResponse
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from rest_framework import permissions
from rest_framework.views import APIView

from anomaly_detection.models import AnomalyRecord
from energy.models import EnergyConsumptionRecord, EnergyMeter
from energy.services import estimate_cost_for_kwh, get_active_tariff
from forecasting.models import MLModel, PredictionBatch
from recommendations.models import EnergyRecommendation


class ExportCSVReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        meter_id = request.query_params.get("meter_id")
        meter = EnergyMeter.objects.filter(pk=meter_id).first() if meter_id else EnergyMeter.objects.first()
        tariff = get_active_tariff(request.user)

        qs = EnergyConsumptionRecord.objects.select_related("meter")
        if meter:
            qs = qs.filter(meter=meter)
        records = qs.order_by("-timestamp")[:500]

        response = HttpResponse(content_type="text/csv")
        filename = f"energy_intelligence_report_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M')}.csv"
        response["Content-Disposition"] = f'attachment; filename="{filename}"'

        writer = csv.writer(response)
        writer.writerow([
            "Meter Code",
            "Timestamp",
            "Consumption (kWh)",
            "Temperature (C)",
            "Humidity (%)",
            "Is Weekend",
            f"Estimated Cost ({tariff.currency})",
        ])
        for rec in records:
            cost = estimate_cost_for_kwh(rec.consumption_kwh, tariff, rec.timestamp.hour)
            writer.writerow([
                rec.meter.meter_code,
                rec.timestamp.isoformat(),
                round(rec.consumption_kwh, 3),
                rec.temperature if rec.temperature is not None else "",
                rec.humidity if rec.humidity is not None else "",
                "Yes" if rec.is_weekend else "No",
                cost,
            ])
        return response


class ExportPDFReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        meter_id = request.query_params.get("meter_id")
        meter = EnergyMeter.objects.filter(pk=meter_id).first() if meter_id else EnergyMeter.objects.first()
        tariff = get_active_tariff(request.user)

        qs = EnergyConsumptionRecord.objects.all()
        if meter:
            qs = qs.filter(meter=meter)
        recent = list(qs.order_by("-timestamp")[: 24 * 30])

        total_kwh = sum(r.consumption_kwh for r in recent)
        days = max(len(recent) / 24.0, 1.0)
        avg_daily = total_kwh / days
        est_monthly_cost = sum(
            estimate_cost_for_kwh(r.consumption_kwh, tariff, r.timestamp.hour) for r in recent
        ) / days * 30.0

        best_model = MLModel.objects.filter(meter=meter, is_best=True).select_related("evaluation").first()
        latest_batch = PredictionBatch.objects.filter(meter=meter).first()
        anomalies = AnomalyRecord.objects.filter(meter=meter).order_by("-timestamp")[:6]
        recs = EnergyRecommendation.objects.filter(meter=meter).order_by("-created_at")[:5]

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter, title="Smart Energy Consumption Prediction Report")
        styles = getSampleStyleSheet()
        story = []

        story.append(Paragraph("SMART ENERGY CONSUMPTION PREDICTION", styles["Title"]))
        story.append(
            Paragraph(
                f"Executive Energy Intelligence Report · Generated {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
                styles["Normal"],
            )
        )
        story.append(Spacer(1, 14))

        # KPI Summary Table
        kpi_data = [
            ["Metric", "Value"],
            ["Target Meter", f"{meter.meter_code} ({meter.name})" if meter else "All Meters"],
            ["30-Day Observed Consumption", f"{total_kwh:,.2f} kWh"],
            ["Average Daily Consumption", f"{avg_daily:,.2f} kWh/day"],
            ["Active Tariff", f"{tariff.name} ({tariff.currency_symbol}{tariff.flat_rate_per_kwh}/kWh flat)"],
            ["Estimated Monthly Bill", f"{tariff.currency_symbol}{est_monthly_cost:,.2f}"],
        ]
        if latest_batch:
            kpi_data.append([
                f"Latest Forecast ({latest_batch.horizon})",
                f"{latest_batch.total_predicted_kwh:,.2f} kWh ({latest_batch.currency_symbol}{latest_batch.estimated_cost:,.2f})",
            ])
        if best_model and hasattr(best_model, "evaluation"):
            ev = best_model.evaluation
            kpi_data.append([
                "Selected ML Model",
                f"{best_model.name} (MAE={ev.mae:.2f}, RMSE={ev.rmse:.2f}, R²={ev.r2_score:.3f})",
            ])

        kpi_table = Table(kpi_data, colWidths=[210, 310])
        kpi_table.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#192019")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#B7F56A")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#303B2F")),
                ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#F5F7F0")),
                ("PADDING", (0, 0), (-1, -1), 6),
            ])
        )
        story.append(kpi_table)
        story.append(Spacer(1, 16))

        story.append(Paragraph("Recent Detected Anomalies (Isolation Forest)", styles["Heading2"]))
        if anomalies:
            anom_data = [["Timestamp", "Observed", "Expected Range", "Severity"]]
            for a in anomalies:
                anom_data.append([
                    a.timestamp.strftime("%Y-%m-%d %H:%M"),
                    f"{a.consumption_kwh:.1f} kWh",
                    f"{a.expected_min_kwh:.1f}–{a.expected_max_kwh:.1f} kWh",
                    a.severity,
                ])
            anom_table = Table(anom_data, colWidths=[140, 100, 160, 120])
            anom_table.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#192019")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#B7F56A")),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ])
            )
            story.append(anom_table)
        else:
            story.append(Paragraph("No anomalies recorded for this meter.", styles["Normal"]))
        story.append(Spacer(1, 16))

        story.append(Paragraph("Energy Optimization Recommendations", styles["Heading2"]))
        if recs:
            for r in recs:
                story.append(
                    Paragraph(
                        f"• <b>[{r.priority}] {r.title}</b> — Est. Monthly Savings: "
                        f"{r.estimated_savings_kwh:.1f} kWh ({tariff.currency_symbol}{r.estimated_savings_cost:.2f})<br/>{r.description}",
                        styles["Normal"],
                    )
                )
                story.append(Spacer(1, 6))
        else:
            story.append(Paragraph("Generate recommendations in the dashboard to populate action items.", styles["Normal"]))

        doc.build(story)
        pdf_bytes = buffer.getvalue()
        buffer.close()

        response = HttpResponse(pdf_bytes, content_type="application/pdf")
        filename = f"energy_intelligence_report_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M')}.pdf"
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        return response
