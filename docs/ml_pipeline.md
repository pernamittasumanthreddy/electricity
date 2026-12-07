# Machine Learning Pipeline Guide

## 1. Data Preprocessing (`ml_engine/preprocessing/cleaner.py`)
- Normalizes column aliases onto `timestamp`, `consumption_kwh`, `temperature`, `humidity`, and `meter_id`.
- Parses mixed/UTC timestamps safely and converts to timezone-naive UTC timestamps.
- Deduplicates `(meter_id, timestamp)` entries, clamps negative kWh values, and imputes internal gaps via linear interpolation.
- Computes IQR outlier bounds (`Q1 - 1.5 * IQR`, `Q3 + 1.5 * IQR`) for diagnostic profiling without deleting valid demand spikes.

## 2. Leakage-Free Feature Engineering (`ml_engine/feature_engineering/features.py`)
- Temporal encodings: `hour`, `day`, `month`, `day_of_week`, `is_weekend`, plus cyclical `sin`/`cos` transforms.
- Strictly causal lags (`shift(1)`, `shift(24)`, `shift(168)`) and rolling 24h/168h statistics computed from shifted past values.
- Chronological train/test split (`80/20`) prevents future leakage.

## 3. Model Tournament & Forecasting (`ml_engine/training/pipeline.py`, `forecaster.py`)
- Trains **Ridge Linear Regression**, **Random Forest Regressor**, **XGBoost Regressor**, and **Neural Sequence Regressor** with `TimeSeriesSplit` CV.
- Evaluates on unseen chronological test splits using `MAE`, `RMSE`, `R²`, and `MAPE`, persisting the winning `.joblib` artifact.
- Forecasts `24h`, `7d`, and `30d` recursively with residual-derived confidence intervals.
