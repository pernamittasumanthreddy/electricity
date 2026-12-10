-- Query index proposal for energy_consumptionrecord
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_02_consumption_meter_ts ON energy_consumptionrecord (meter_id, timestamp DESC);
