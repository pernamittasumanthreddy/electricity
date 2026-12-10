-- Query index proposal for accounts_auditevent
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_10_audit_events_ts ON accounts_auditevent (user_id, created_at DESC);
