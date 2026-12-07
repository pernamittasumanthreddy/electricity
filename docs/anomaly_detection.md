# Contextual Anomaly Detection Design

Unlike naive threshold rules that falsely flag normal afternoon peak demand as anomalous, `ml_engine/prediction/anomaly.py` pairs **Isolation Forest** with contextual `(hour, day_of_week >= 5)` quartile baselines (`Q25`, `median`, `Q75`, `IQR`).

## Detection Criteria
A reading is recorded as an anomaly only when **both**:
1. `IsolationForest.predict()` flags the multivariate point (`consumption_kwh`, `residual`, `delta_1h`, cyclical `hour`, `is_weekend`, `temperature`) as an outlier (`-1`), **AND**
2. Observed kWh falls outside `[expected_min, expected_max]` or exhibits an abrupt 1-hour step change.

## Categories & Severities
- `NIGHTTIME_SURGE`, `UNEXPECTED_SPIKE`, `ABNORMAL_DROP`, `SUDDEN_SHIFT`
- Severities (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) derived from contextual z-score and deviation ratio.
