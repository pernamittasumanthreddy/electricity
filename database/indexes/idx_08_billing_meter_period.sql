-- Query index proposal for energy_billingestimate
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_08_billing_meter_period ON energy_billingestimate (meter_id, billing_month);
