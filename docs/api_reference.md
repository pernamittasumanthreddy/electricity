# REST API Reference — Smart Energy Consumption Prediction

All authenticated endpoints require `Authorization: Bearer <access_token>`.

## Authentication (`/api/auth/`)
| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| POST | `/api/auth/register/` | Public | Register a `USER` or `ANALYST` account and receive JWT tokens |
| POST | `/api/auth/login/` | Public | Authenticate via username or email |
| POST | `/api/auth/logout/` | Authenticated | Blacklist refresh token |
| POST | `/api/auth/token/refresh/` | Public | Rotate access & refresh JWT tokens |
| POST | `/api/auth/forgot-password/` | Public | Generate time-limited reset token |
| POST | `/api/auth/reset-password/` | Public | Confirm password reset using token |
| GET/PATCH | `/api/auth/profile/` | Authenticated | Read or update user & facility profile |
| GET | `/api/auth/notifications/` | Authenticated | List Smart Alert Center notifications |
| GET/PATCH | `/api/auth/users/` | Admin | Manage user roles and active status |

## Energy, Tariffs & Cost (`/api/energy/`)
| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| GET/POST | `/api/energy/meters/` | Auth / Analyst+ | List or register smart electricity meters |
| GET | `/api/energy/records/` | Authenticated | Paginated hourly consumption telemetry |
| GET/POST | `/api/energy/tariffs/` | Authenticated | List or create Time-of-Use / flat electricity tariffs |
| GET | `/api/energy/cost-estimate/` | Authenticated | Daily, weekly, monthly, and annual cost estimates |

## Datasets & ETL (`/api/datasets/`)
| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| POST | `/api/datasets/upload/` | Authenticated | Upload CSV, clean duplicates/gaps, and ingest records |
| GET | `/api/datasets/<id>/preview/` | Authenticated | Inspect sample rows and preprocessing summary |

## ML Forecasting (`/api/forecasting/`)
| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| GET | `/api/forecasting/models/` | Authenticated | List trained models, evaluation metrics, and feature drivers |
| POST | `/api/forecasting/train/` | Authenticated | Run chronological CV + test evaluation across ML models |
| POST | `/api/forecasting/predict/` | Authenticated | Generate `24h`, `7d`, or `30d` recursive forecasts |
| GET | `/api/forecasting/history/` | Authenticated | Audit past prediction batches |

## Anomalies, Recommendations, Analytics & Reports
| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| POST | `/api/anomalies/scan/` | Authenticated | Run Isolation Forest contextual anomaly scan |
| POST | `/api/recommendations/generate/` | Authenticated | Generate data-grounded efficiency recommendations |
| GET | `/api/analytics/overview/` | Authenticated | KPIs, efficiency score, and intelligence timeline |
| GET | `/api/analytics/peak-analysis/` | Authenticated | Peak hours, 7×24 heatmap, 35-day calendar, weekday/weekend |
| GET | `/api/reports/export/csv/` | Authenticated | Download audited CSV report |
| GET | `/api/reports/export/pdf/` | Authenticated | Download ReportLab executive PDF report |
