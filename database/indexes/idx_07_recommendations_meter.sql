-- Query index proposal for recommendations_recommendation
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_07_recommendations_meter ON recommendations_recommendation (meter_id, priority);
