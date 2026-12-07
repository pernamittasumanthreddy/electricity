import numpy as np
import pandas as pd
import pytest

from ml_engine.preprocessing.cleaner import analyze_outliers, clean_energy_dataframe, standardize_columns


def test_standardize_columns_aliases():
    df = pd.DataFrame({"DateTime": ["2025-01-01 00:00:00"], "kwh": [42.5], "temp_c": [21.0]})
    out = standardize_columns(df)
    assert "timestamp" in out.columns
    assert "consumption_kwh" in out.columns
    assert "temperature" in out.columns


def test_standardize_columns_missing_required_raises():
    df = pd.DataFrame({"time_col": ["2025-01-01"], "other": [1.0]})
    with pytest.raises(ValueError, match="timestamp"):
        standardize_columns(df)


def test_cleaner_clamps_negative_and_reports_iqr():
    df = pd.DataFrame(
        {
            "timestamp": [f"2025-01-01 {h:02d}:00:00" for h in range(6)],
            "consumption_kwh": [30.0, -5.0, 34.0, 36.0, 35.0, 200.0],
        }
    )
    cleaned, report = clean_energy_dataframe(df)
    assert (cleaned["consumption_kwh"] >= 0.0).all()
    assert report.missing_values_filled >= 1
    assert report.has_temperature is False


def test_analyze_outliers_bounds():
    s = pd.Series([20.0, 22.0, 21.0, 23.0, 19.0, 120.0])
    count, lower, upper = analyze_outliers(s)
    assert count == 1
    assert lower >= 0.0
    assert upper < 120.0
