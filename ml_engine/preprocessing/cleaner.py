from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np
import pandas as pd


COLUMN_ALIASES = {
    "timestamp": ["timestamp", "datetime", "date_time", "date", "time", "recorded_at"],
    "consumption_kwh": [
        "consumption_kwh",
        "kwh",
        "energy_kwh",
        "electricity_kwh",
        "usage_kwh",
        "consumption",
        "usage",
        "load_kwh",
    ],
    "temperature": ["temperature", "temp", "temp_c", "temperature_c"],
    "humidity": ["humidity", "humidity_pct", "rel_humidity", "rh"],
    "meter_id": ["meter_id", "meter", "building_id", "building", "meter_code"],
}


@dataclass
class PreprocessingReport:
    raw_rows: int
    cleaned_rows: int
    duplicates_removed: int
    missing_values_filled: int
    outlier_count: int
    iqr_lower_bound: float
    iqr_upper_bound: float
    has_temperature: bool
    has_humidity: bool
    date_start: str
    date_end: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "raw_rows": self.raw_rows,
            "cleaned_rows": self.cleaned_rows,
            "duplicates_removed": self.duplicates_removed,
            "missing_values_filled": self.missing_values_filled,
            "outlier_count": self.outlier_count,
            "iqr_lower_bound": round(self.iqr_lower_bound, 3),
            "iqr_upper_bound": round(self.iqr_upper_bound, 3),
            "has_temperature": self.has_temperature,
            "has_humidity": self.has_humidity,
            "date_start": self.date_start,
            "date_end": self.date_end,
        }


def standardize_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Map flexible CSV header names onto canonical schema columns."""
    renamed = {}
    lower_cols = {c.strip().lower(): c for c in df.columns}
    for canonical, aliases in COLUMN_ALIASES.items():
        for alias in aliases:
            if alias in lower_cols:
                renamed[lower_cols[alias]] = canonical
                break
    out = df.rename(columns=renamed).copy()
    if "timestamp" not in out.columns or "consumption_kwh" not in out.columns:
        raise ValueError(
            "Dataset must contain 'timestamp' and 'consumption_kwh' columns "
            f"(found: {list(df.columns)})."
        )
    return out


def analyze_outliers(series: pd.Series) -> tuple[int, float, float]:
    """Compute IQR bounds and count statistical outliers without deleting valid demand spikes."""
    q1 = float(series.quantile(0.25))
    q3 = float(series.quantile(0.75))
    iqr = max(q3 - q1, 1e-6)
    lower = max(0.0, q1 - 1.5 * iqr)
    upper = q3 + 1.5 * iqr
    count = int(((series < lower) | (series > upper)).sum())
    return count, lower, upper


def clean_energy_dataframe(df: pd.DataFrame) -> tuple[pd.DataFrame, PreprocessingReport]:
    """Clean, deduplicate, convert timestamps, and impute missing values."""
    work = standardize_columns(df)
    raw_rows = len(work)

    work["timestamp"] = pd.to_datetime(work["timestamp"], errors="coerce", utc=True)
    work = work.dropna(subset=["timestamp"])
    work["timestamp"] = work["timestamp"].dt.tz_localize(None)

    for num_col in ("consumption_kwh", "temperature", "humidity"):
        if num_col in work.columns:
            work[num_col] = pd.to_numeric(work[num_col], errors="coerce")

    work = work.sort_values("timestamp")
    before_dedup = len(work)
    if "meter_id" in work.columns:
        work = work.drop_duplicates(subset=["meter_id", "timestamp"], keep="first")
    else:
        work = work.drop_duplicates(subset=["timestamp"], keep="first")
    duplicates_removed = before_dedup - len(work)

    # Remove negative impossible kWh values by setting to NaN before interpolation
    work.loc[work["consumption_kwh"] < 0, "consumption_kwh"] = np.nan

    missing_before = int(work["consumption_kwh"].isna().sum())
    has_temperature = bool("temperature" in work.columns and work["temperature"].notna().any())
    has_humidity = bool("humidity" in work.columns and work["humidity"].notna().any())

    if has_temperature:
        missing_before += int(work["temperature"].isna().sum())
    if has_humidity:
        missing_before += int(work["humidity"].isna().sum())

    # Causal interpolation: linear interpolate internal gaps, then bfill/ffill edges
    work["consumption_kwh"] = (
        work["consumption_kwh"].interpolate(method="linear", limit_direction="both")
    )
    if has_temperature:
        work["temperature"] = work["temperature"].interpolate(
            method="linear", limit_direction="both"
        )
    else:
        work["temperature"] = 22.0

    if has_humidity:
        work["humidity"] = work["humidity"].interpolate(
            method="linear", limit_direction="both"
        )
    else:
        work["humidity"] = 50.0

    work = work.dropna(subset=["consumption_kwh"]).reset_index(drop=True)
    if work.empty:
        raise ValueError("No valid energy consumption rows remain after preprocessing.")

    outlier_count, lower, upper = analyze_outliers(work["consumption_kwh"])

    report = PreprocessingReport(
        raw_rows=raw_rows,
        cleaned_rows=len(work),
        duplicates_removed=duplicates_removed,
        missing_values_filled=missing_before,
        outlier_count=outlier_count,
        iqr_lower_bound=lower,
        iqr_upper_bound=upper,
        has_temperature=has_temperature,
        has_humidity=has_humidity,
        date_start=work["timestamp"].iloc[0].isoformat(),
        date_end=work["timestamp"].iloc[-1].isoformat(),
    )
    return work, report
