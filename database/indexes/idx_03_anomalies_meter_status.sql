-- Query index proposal for anomaly_detection_anomalyalert
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_03_anomalies_meter_status ON anomaly_detection_anomalyalert (meter_id, status, detected_at DESC);
