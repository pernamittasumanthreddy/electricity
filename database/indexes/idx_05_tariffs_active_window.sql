-- Query index proposal for energy_tariffplan
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_05_tariffs_active_window ON energy_tariffplan (is_active, start_hour, end_hour);
