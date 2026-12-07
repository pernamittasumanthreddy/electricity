-- Normalized PostgreSQL Reference Schema for SMART ENERGY CONSUMPTION PREDICTION
-- Managed programmatically by Django ORM migrations (backend/*/migrations/).

CREATE TABLE IF NOT EXISTS accounts_user (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(150) UNIQUE NOT NULL,
    email VARCHAR(254) UNIQUE NOT NULL,
    password VARCHAR(128) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'USER',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS accounts_userprofile (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT UNIQUE NOT NULL REFERENCES accounts_user(id) ON DELETE CASCADE,
    organization VARCHAR(120) NOT NULL DEFAULT '',
    facility_name VARCHAR(120) NOT NULL DEFAULT '',
    timezone VARCHAR(60) NOT NULL DEFAULT 'UTC',
    alert_threshold_pct DOUBLE PRECISION NOT NULL DEFAULT 20.0,
    monthly_budget_limit DOUBLE PRECISION NOT NULL DEFAULT 1500.0
);

CREATE TABLE IF NOT EXISTS energy_energymeter (
    id BIGSERIAL PRIMARY KEY,
    meter_code VARCHAR(64) UNIQUE NOT NULL,
    name VARCHAR(120) NOT NULL,
    location VARCHAR(160) NOT NULL DEFAULT '',
    meter_type VARCHAR(24) NOT NULL DEFAULT 'COMMERCIAL',
    capacity_kw DOUBLE PRECISION NOT NULL DEFAULT 250.0,
    owner_id BIGINT REFERENCES accounts_user(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS energy_energyconsumptionrecord (
    id BIGSERIAL PRIMARY KEY,
    meter_id BIGINT NOT NULL REFERENCES energy_energymeter(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL,
    consumption_kwh DOUBLE PRECISION NOT NULL,
    temperature DOUBLE PRECISION,
    humidity DOUBLE PRECISION,
    day_of_week SMALLINT NOT NULL,
    is_weekend BOOLEAN NOT NULL DEFAULT FALSE,
    dataset_source VARCHAR(160) NOT NULL DEFAULT 'system',
    UNIQUE (meter_id, timestamp)
);
CREATE INDEX IF NOT EXISTS idx_energy_record_meter_ts ON energy_energyconsumptionrecord (meter_id, timestamp);

CREATE TABLE IF NOT EXISTS energy_electricitytariff (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    user_id BIGINT REFERENCES accounts_user(id) ON DELETE CASCADE,
    currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    currency_symbol VARCHAR(6) NOT NULL DEFAULT '$',
    flat_rate_per_kwh DOUBLE PRECISION NOT NULL DEFAULT 0.14,
    peak_rate_per_kwh DOUBLE PRECISION NOT NULL DEFAULT 0.22,
    off_peak_rate_per_kwh DOUBLE PRECISION NOT NULL DEFAULT 0.09,
    peak_start_hour SMALLINT NOT NULL DEFAULT 17,
    peak_end_hour SMALLINT NOT NULL DEFAULT 21,
    use_time_of_use BOOLEAN NOT NULL DEFAULT TRUE,
    is_default BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS datasets_uploadeddataset (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    file VARCHAR(255) NOT NULL,
    uploaded_by_id BIGINT REFERENCES accounts_user(id) ON DELETE SET NULL,
    meter_id BIGINT REFERENCES energy_energymeter(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PROCESSING',
    row_count INTEGER NOT NULL DEFAULT 0,
    cleaned_rows INTEGER NOT NULL DEFAULT 0,
    duplicates_removed INTEGER NOT NULL DEFAULT 0,
    missing_filled INTEGER NOT NULL DEFAULT 0,
    outlier_count INTEGER NOT NULL DEFAULT 0,
    validation_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS forecasting_mlmodel (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(140) NOT NULL,
    model_key VARCHAR(50) NOT NULL,
    meter_id BIGINT REFERENCES energy_energymeter(id) ON DELETE CASCADE,
    version VARCHAR(40) NOT NULL,
    artifact_path VARCHAR(400) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    is_best BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'READY',
    training_seconds DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS forecasting_modelevaluationresult (
    id BIGSERIAL PRIMARY KEY,
    ml_model_id BIGINT UNIQUE NOT NULL REFERENCES forecasting_mlmodel(id) ON DELETE CASCADE,
    mae DOUBLE PRECISION NOT NULL,
    rmse DOUBLE PRECISION NOT NULL,
    r2_score DOUBLE PRECISION NOT NULL,
    mape DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    cv_rmse DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    residual_std DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    actual_vs_predicted JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS forecasting_predictionbatch (
    id BIGSERIAL PRIMARY KEY,
    meter_id BIGINT NOT NULL REFERENCES energy_energymeter(id) ON DELETE CASCADE,
    ml_model_id BIGINT REFERENCES forecasting_mlmodel(id) ON DELETE SET NULL,
    requested_by_id BIGINT REFERENCES accounts_user(id) ON DELETE SET NULL,
    horizon VARCHAR(10) NOT NULL,
    total_predicted_kwh DOUBLE PRECISION NOT NULL,
    estimated_cost DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS forecasting_predictionrecord (
    id BIGSERIAL PRIMARY KEY,
    batch_id BIGINT NOT NULL REFERENCES forecasting_predictionbatch(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL,
    predicted_kwh DOUBLE PRECISION NOT NULL,
    lower_bound_kwh DOUBLE PRECISION NOT NULL,
    upper_bound_kwh DOUBLE PRECISION NOT NULL,
    estimated_cost DOUBLE PRECISION NOT NULL,
    is_peak_hour BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS anomaly_detection_anomalyrecord (
    id BIGSERIAL PRIMARY KEY,
    meter_id BIGINT NOT NULL REFERENCES energy_energymeter(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL,
    consumption_kwh DOUBLE PRECISION NOT NULL,
    expected_min_kwh DOUBLE PRECISION NOT NULL,
    expected_max_kwh DOUBLE PRECISION NOT NULL,
    anomaly_score DOUBLE PRECISION NOT NULL,
    severity VARCHAR(16) NOT NULL,
    category VARCHAR(50) NOT NULL,
    explanation TEXT NOT NULL,
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (meter_id, timestamp)
);

CREATE TABLE IF NOT EXISTS recommendations_energyrecommendation (
    id BIGSERIAL PRIMARY KEY,
    meter_id BIGINT REFERENCES energy_energymeter(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(60) NOT NULL,
    priority VARCHAR(16) NOT NULL,
    estimated_savings_kwh DOUBLE PRECISION NOT NULL,
    estimated_savings_cost DOUBLE PRECISION NOT NULL,
    is_applied BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS accounts_usernotification (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES accounts_user(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    level VARCHAR(20) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
