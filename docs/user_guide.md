# User Guide — Smart Energy Consumption Prediction

## Quick Walkthrough
1. **Landing Page (`/`)**: Explore platform overview, live telemetry preview chart, and click **Explore Platform** or **Sign In**.
2. **Authentication (`/login`, `/register`)**: Sign in with a seeded demo account (`admin`, `analyst`, `user`) or register a new account.
3. **Energy Intelligence Hub (`/dashboard`)**: Inspect total kWh, predicted next-day load, TOU monthly bill estimate, Efficiency Score, 7×24 Peak Heatmap, Usage Calendar, and export CSV/PDF reports.
4. **ML Forecasting (`/forecasting`)**: Select a meter, choose `24h`, `7d`, or `30d` horizon, inspect confidence bounds, compare `MAE`/`RMSE`/`R²`, and view Top ML Feature Drivers.
5. **Anomalies & Recommendations (`/anomalies`)**: Run Isolation Forest scans, filter by severity, resolve alerts, and apply savings recommendations.
6. **Datasets (`/datasets`) & Tariffs (`/tariffs`)**: Upload custom `.csv` files, apply Time-of-Use tariff presets, and configure alert thresholds.
