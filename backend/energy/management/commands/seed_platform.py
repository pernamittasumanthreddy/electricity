from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand

from accounts.models import User, UserNotification, UserProfile
from anomaly_detection.services import run_anomaly_scan_for_meter
from datasets.views import ingest_dataframe_for_meter
from energy.models import ElectricityTariff, EnergyConsumptionRecord, EnergyMeter
from forecasting.services import generate_prediction_batch, run_training_for_meter
from ml_engine.sample_data import generate_sample_energy_dataset
from recommendations.engine import generate_recommendations_for_meter


class Command(BaseCommand):
    help = "Seed users, sample energy dataset, train real ML models, and populate predictions/anomalies."

    def handle(self, *args, **options):
        self.stdout.write("1. Seeding demo RBAC users...")
        users_spec = [
            ("admin", "admin@gridmind.ai", "Admin@1234", User.Role.ADMIN, "GridMind Operations", "Command HQ"),
            ("analyst", "analyst@gridmind.ai", "Analyst@1234", User.Role.ANALYST, "GridMind Analytics", "Sector Lab 02"),
            ("user", "user@gridmind.ai", "User@1234", User.Role.USER, "GreenTower Facility", "Tower B"),
        ]
        admin_user = None
        for uname, email, pwd, role, org, fac in users_spec:
            u, created = User.objects.get_or_create(
                username=uname,
                defaults={"email": email, "role": role, "is_staff": role == User.Role.ADMIN},
            )
            if created:
                u.set_password(pwd)
                u.save()
            UserProfile.objects.get_or_create(
                user=u,
                defaults={"organization": org, "facility_name": fac},
            )
            if role == User.Role.ADMIN:
                admin_user = u

        self.stdout.write("2. Ensuring default electricity tariff...")
        if not ElectricityTariff.objects.exists():
            ElectricityTariff.objects.create(
                name="Smart Grid Time-of-Use Standard",
                currency="USD",
                currency_symbol="$",
                flat_rate_per_kwh=0.14,
                peak_rate_per_kwh=0.22,
                off_peak_rate_per_kwh=0.09,
                peak_start_hour=17,
                peak_end_hour=21,
                use_time_of_use=True,
                is_default=True,
            )

        sample_path = Path(settings.SAMPLE_DATASET_PATH)
        if not sample_path.exists():
            self.stdout.write(f"3. Generating sample dataset at {sample_path}...")
            df = generate_sample_energy_dataset(sample_path, days=90, seed=42)
        else:
            import pandas as pd
            df = pd.read_csv(sample_path)

        default_meter, _ = EnergyMeter.objects.get_or_create(
            meter_code="MTR-HQ-01",
            defaults={
                "name": "HQ Smart Grid Tower",
                "location": "North Energy District · Sector A",
                "meter_type": EnergyMeter.MeterType.COMMERCIAL,
                "capacity_kw": 250.0,
                "owner": admin_user,
            },
        )

        if EnergyConsumptionRecord.objects.count() == 0:
            self.stdout.write("4. Ingesting sample energy consumption records...")
            _, count = ingest_dataframe_for_meter(df, default_meter, "sample_energy_consumption.csv")
            self.stdout.write(f"   Ingested {count} hourly records.")
        else:
            self.stdout.write("4. Consumption records already present; skipping ingestion.")

        for meter in EnergyMeter.objects.all():
            if not meter.ml_models.exists():
                self.stdout.write(f"5. Training ML models for {meter.meter_code}...")
                res = run_training_for_meter(meter=meter, user=admin_user)
                best = res["best_model"]
                self.stdout.write(
                    f"   Best model: {best.name} (RMSE={best.evaluation.rmse:.3f}, R2={best.evaluation.r2_score:.3f})"
                )
            if not meter.prediction_batches.exists():
                self.stdout.write(f"6. Generating 24h & 7d forecasts for {meter.meter_code}...")
                generate_prediction_batch(meter=meter, horizon="24h", user=admin_user)
                generate_prediction_batch(meter=meter, horizon="7d", user=admin_user)

            if not meter.anomalies.exists():
                self.stdout.write(f"7. Running Isolation Forest anomaly scan for {meter.meter_code}...")
                anomalies = run_anomaly_scan_for_meter(meter=meter, user=admin_user)
                self.stdout.write(f"   Detected {len(anomalies)} anomalies.")

            if not meter.recommendations.exists():
                self.stdout.write(f"8. Generating energy recommendations for {meter.meter_code}...")
                generate_recommendations_for_meter(meter=meter, user=admin_user)

        if not UserNotification.objects.exists():
            UserNotification.objects.create(
                user=None,
                title="GridMind ML Engine Online",
                message="All forecasting models trained and evaluated on chronological unseen test splits.",
                level=UserNotification.Level.SUCCESS,
                category="SYSTEM",
            )

        self.stdout.write(self.style.SUCCESS("Smart Energy Platform seeded successfully!"))
