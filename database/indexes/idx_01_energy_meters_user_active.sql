-- Query index proposal for energy_energymeter
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_01_energy_meters_user_active ON energy_energymeter (owner_id, is_active);
