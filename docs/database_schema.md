# Database Design & Indexing

## Normalized Entities (`database/schema.sql`)
- `accounts_user` & `accounts_userprofile`: Custom RBAC user (`ADMIN`, `ANALYST`, `USER`) and facility thresholds.
- `energy_energymeter` & `energy_energyconsumptionrecord`: Indexed on `(meter_id, timestamp)` with unique constraint per meter/hour.
- `energy_electricitytariff`: Supports both flat and Time-of-Use (`peak_start_hour`..`peak_end_hour`) rates.
- `datasets_uploadeddataset`: Stores preprocessing metrics (`row_count`, `cleaned_rows`, `duplicates_removed`, `outlier_count`).
- `forecasting_mlmodel`, `forecasting_modelevaluationresult`, `forecasting_predictionbatch`, `forecasting_predictionrecord`: Tracks model versions, test metrics, and kWh forecasts.
- `anomaly_detection_anomalyrecord`, `recommendations_energyrecommendation`, `accounts_usernotification`: Persists alerts, contextual anomaly bounds, and savings recommendations.

## Switching to PostgreSQL
Set `DB_ENGINE=postgresql` and provide `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, and `POSTGRES_PORT` in `.env`, then run `python backend/manage.py migrate`.
