# Architecture Overview — Smart Energy Consumption Prediction

## System Layers

1. **Presentation Layer (`frontend/`)**
   - Built with React 18, TypeScript, Tailwind CSS, Framer Motion, Recharts, and React Three Fiber (`@react-three/fiber`).
   - Design Palette: `#101510` obsidian-forest canvas, `#192019` secondary surface, `#B7F56A` electric lime primary accent, `#D8FF9A` secondary accent, `#F5F7F0` primary ink, `#A3AD9F` muted ink, `#303B2F` structural borders.
   - Communicates exclusively via REST + JWT Bearer authentication (`/api/*`).

2. **Application & API Layer (`backend/`)**
   - Django 5 + Django REST Framework + SimpleJWT + ReportLab + Celery.
   - Modular domain apps: `accounts`, `energy`, `datasets`, `forecasting`, `anomaly_detection`, `recommendations`, `analytics`, `reports`.
   - RBAC enforcement across `ADMIN`, `ANALYST`, and `USER` roles.

3. **Machine Learning Pipeline (`ml_engine/`)**
   - **Preprocessing (`ml_engine/preprocessing/cleaner.py`)**: Column normalization, timestamp parsing, duplicate elimination, causal missing-value interpolation, and IQR outlier profiling.
   - **Feature Engineering (`ml_engine/feature_engineering/features.py`)**: Strictly leakage-free causal features (`hour`, `day`, `month`, `day_of_week`, `is_weekend`, cyclical `sin/cos`, `lag_1`, `lag_24`, `lag_168`, `rolling_mean_24`, `rolling_std_24`, `prev_day_mean`, `prev_week_mean`, `temperature`, `humidity`, `temp_squared`) and chronological train/test splits.
   - **Model Tournament (`ml_engine/training/pipeline.py`)**: Trains and compares Linear Regression (Ridge), Random Forest, XGBoost, and Neural Sequence Regressor using `TimeSeriesSplit` CV and unseen holdout evaluation (`MAE`, `RMSE`, `R²`, `MAPE`). Saves artifacts via `joblib`.
   - **Recursive Forecaster (`ml_engine/prediction/forecaster.py`)**: Generates 24h, 7d, and 30d hourly kWh projections with residual-based prediction intervals.
   - **Anomaly Detector (`ml_engine/prediction/anomaly.py`)**: Contextual `IsolationForest` combined with `(hour, is_weekend)` quartile baselines to prevent false-positive flagging on normal afternoon peaks.

4. **Database Layer (`database/` & Django ORM)**
   - Configured for **PostgreSQL** (`DB_ENGINE=postgresql`, used in `docker-compose.yml`) with zero-config **SQLite** fallback (`DB_ENGINE=sqlite`) for instant local execution.
