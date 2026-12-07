# Testing Strategy

## 1. Machine Learning Unit Suite (`tests/ml/`)
Tests preprocessing, causal lag isolation, chronological train/test splits, all four estimators, regression metrics, recursive forecasting (`24h`/`7d`/`30d`), Isolation Forest anomaly detection, and missing-weather resilience.

## 2. Backend Integration Suite (`tests/backend/`)
Tests JWT registration/login/reset, RBAC permissions, CSV upload validation, ML training/forecasting endpoints, anomaly resolution, recommendations, analytics endpoints, and CSV/PDF report exports.

## 3. Frontend Component Suite (`frontend/src/__tests__/`)
Vitest + React Testing Library specs verifying the landing page, auth flows, protected routing, dashboard granularities, forecasting drivers, anomaly filters, datasets, tariffs, and admin console.

## Running All Suites
```powershell
.\backend\venv\Scripts\pytest.exe -v
cd frontend; npm test; npm run build
```
