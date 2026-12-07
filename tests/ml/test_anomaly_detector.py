import pandas as pd

from ml_engine.prediction.anomaly import detect_consumption_anomalies


def test_anomaly_detector_skips_short_history():
    df = pd.DataFrame(
        {
            "timestamp": pd.date_range("2025-01-01", periods=12, freq="h"),
            "consumption_kwh": [40.0] * 12,
        }
    )
    assert detect_consumption_anomalies(df) == []


def test_anomaly_detector_flags_extreme_night_spike():
    ts = pd.date_range("2025-01-01", periods=24 * 14, freq="h")
    kwh = [45.0 if (t.hour < 6 or t.hour >= 22) else 75.0 for t in ts]
    # Inject clear 3 AM surge
    kwh[24 * 10 + 3] = 240.0
    df = pd.DataFrame({"timestamp": ts, "consumption_kwh": kwh})
    anomalies = detect_consumption_anomalies(df, contamination=0.04)
    assert any(a["consumption_kwh"] == 240.0 and a["category"] == "NIGHTTIME_SURGE" for a in anomalies)
