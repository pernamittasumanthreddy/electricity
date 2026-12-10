-- Query index proposal for forecasting_forecastrun
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_04_forecasts_meter_created ON forecasting_forecastrun (meter_id, created_at DESC);
