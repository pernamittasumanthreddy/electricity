# SMART ENERGY CONSUMPTION PREDICTION

An end-to-end, production-style **Smart Energy Intelligence Platform** built with **React + TypeScript + Tailwind CSS + Framer Motion + Three.js + Recharts**, **Django + Django REST Framework + JWT**, **PostgreSQL / SQLite**, and a real **Scikit-learn + XGBoost + Isolation Forest** Machine Learning pipeline.

---

## Core Capabilities

- **Dark Futuristic Editorial Landing Page**: Full-screen parallax smart-city visualization, Three.js interactive energy lattice core, Framer Motion particle/circuit animations, animated statistics counters, circular energy gauges, and live database-backed telemetry preview.
- **Role-Based JWT Authentication**: Registration, Login, Logout (with token blacklisting), Password Recovery token flow, Profile management, and RBAC across `ADMIN`, `ANALYST`, and `USER`.
- **Real Machine Learning Pipeline (`ml_engine/`)**:
  - **Preprocessing**: Flexible CSV column mapping, timestamp normalization, duplicate removal, linear gap interpolation, and IQR outlier profiling.
  - **Leakage-Free Feature Engineering**: Cyclical hour/month encodings, causal lags (`lag_1`, `lag_24`, `lag_168`), rolling 24h mean/std, previous day/week averages, and temperature/humidity nonlinearities on chronological train/test splits.
  - **Multi-Model Tournament**: Trains & compares **Linear Regression (Ridge)**, **Random Forest Regressor**, **XGBoost Regressor**, and **Neural Sequence Regressor (LSTM-Equiv)** using `TimeSeriesSplit` cross-validation and unseen test evaluation (`MAE`, `RMSE`, `R²`, `MAPE`). Saves artifacts via `Joblib`.
  - **Recursive Multi-Step Forecasting**: Generates `24h`, `7d`, and `30d` predictions in kWh with residual prediction intervals, clearly separating actual historical values from future forecasts.
- **Contextual Anomaly Detection**: `IsolationForest` combined with `(hour, is_weekend)` quartile baselines to detect nighttime surges, abnormal drops, and sudden load shifts without mislabeling normal daytime peaks.
- **User-Defined Tariff & Cost Engine**: Configurable flat and Time-of-Use (peak/off-peak) electricity rates calculating daily, weekly, and monthly cost projections (`Estimated Cost = Predicted Energy × Tariff`) and peak-shift savings.
- **Data-Driven Recommendations & Reports**: Automated efficiency scoring (0–100), Peak Consumption Heatmap (7×24), Electricity Usage Calendar, Energy Intelligence Timeline, and downloadable **CSV** and **ReportLab PDF** executive reports.

---

## Project Architecture

```text
electricity/
├── frontend/                  # React 18, TypeScript, Tailwind, Framer Motion, Recharts, Three.js
│   └── src/
│       ├── animations/        # Motion primitives, particle circuits, circular gauges
│       ├── assets/            # Futuristic smart-city hero image
│       ├── charts/            # Chart integrations
│       ├── components/        # Navbar, ProtectedRoute, SmartGrid3D
│       ├── context/           # AuthContext (JWT state)
│       ├── layouts/           # DashboardLayout with Smart Alert Center
│       ├── pages/             # Landing, Auth, Dashboard, Forecasting, Anomalies, Datasets, Tariffs, Admin
│       ├── services/          # Axios API client with JWT refresh
│       └── styles/            # Tailwind + dark-green #101510 / #B7F56A design system
├── backend/                   # Django 5 + DRF + SimpleJWT + Celery + ReportLab
│   ├── config/                # Settings, URLs, Celery, exception handler
│   ├── accounts/              # Custom User (ADMIN/ANALYST/USER), Profile, Reset Tokens, Notifications
│   ├── energy/                # EnergyMeter, EnergyConsumptionRecord, ElectricityTariff, seed command
│   ├── datasets/              # CSV upload, validation & preprocessing ETL
│   ├── forecasting/           # MLModel, ModelEvaluationResult, PredictionBatch, PredictionRecord
│   ├── anomaly_detection/     # Isolation Forest AnomalyRecord & resolution workflow
│   ├── recommendations/       # Rule-based EnergyRecommendation engine
│   ├── analytics/             # Overview, granular series, peak heatmap, usage calendar, admin stats
│   └── reports/               # CSV & PDF report generators
├── ml_engine/                 # Standalone Python ML pipeline
│   ├── preprocessing/
│   ├── feature_engineering/
│   ├── models/
│   ├── training/
│   ├── evaluation/
│   ├── prediction/
│   └── saved_models/          # Persisted .joblib models & Matplotlib diagnostic plots
├── database/
│   └── schema.sql             # PostgreSQL reference DDL
├── data/
│   └── sample_energy_consumption.csv
├── tests/
│   ├── ml/                    # Pytest ML pipeline tests
│   └── backend/               # Pytest Django REST API & RBAC tests
├── docs/
│   └── architecture.md
└── docker-compose.yml         # PostgreSQL + Redis + Django + Celery + Nginx Frontend
```

---

## Quick Start (Local Development)

### 1. Environment Setup
Copy `.env.example` to `.env` if you want custom settings (by default, local development uses SQLite when `DB_ENGINE=sqlite` and switches to PostgreSQL when `DB_ENGINE=postgresql`).

### 2. Backend & ML Setup (Windows PowerShell)
```powershell
cd backend
.\venv\Scripts\activate
python manage.py migrate
python manage.py seed_platform
python manage.py runserver 8000
```

> `seed_platform` automatically generates `data/sample_energy_consumption.csv` (90 days × 2 smart meters), ingests ~4,320 hourly records, trains & evaluates all ML models, saves `.joblib` artifacts, and runs initial 24h/7d forecasts, Isolation Forest anomaly scans, and recommendations.

### 3. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 4. Seeded Demo Credentials (Local Testing)
| Role | Username | Password |
| :--- | :--- | :--- |
| Administrator | `admin` | `Admin@1234` |
| Energy Analyst | `analyst` | `Analyst@1234` |
| Regular User | `user` | `User@1234` |

---

## Running with Docker & PostgreSQL

```bash
docker compose up --build
```
- Frontend (Nginx): `http://localhost:8080`
- Backend API: `http://localhost:8000/api/health/`
- PostgreSQL: `localhost:5432`
- Redis + Celery Worker: Active asynchronously

---

## Running Automated Tests

```powershell
# Backend & ML Pipeline Tests (Pytest)
.\backend\venv\Scripts\pytest.exe -v

# Frontend Component & UI Tests (Vitest)
cd frontend
npm test
```
