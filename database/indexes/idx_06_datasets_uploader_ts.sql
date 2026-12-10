-- Query index proposal for datasets_uploadeddataset
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_06_datasets_uploader_ts ON datasets_uploadeddataset (uploaded_by_id, created_at DESC);
