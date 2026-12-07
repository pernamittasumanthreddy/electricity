export type UserRole = "ADMIN" | "ANALYST" | "USER";

export interface UserProfile {
  organization: string;
  facility_name: string;
  phone: string;
  timezone: string;
  alert_threshold_pct: number;
  monthly_budget_limit: number;
  updated_at: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
  date_joined: string;
  profile?: UserProfile;
}

export interface EnergyMeter {
  id: number;
  meter_code: string;
  name: string;
  location: string;
  meter_type: string;
  capacity_kw: number;
  is_active: boolean;
  record_count: number;
}

export interface EfficiencyScore {
  score: number;
  grade: string;
  load_factor: number;
  baseload_efficiency: number;
  anomaly_health: number;
  predictability: number;
}

export interface TimelineEvent {
  id: string;
  type: "DATASET" | "MODEL" | "ANOMALY" | "FORECAST";
  title: string;
  detail: string;
  timestamp: string;
}

export interface DashboardOverview {
  meter: {
    id: number;
    meter_code: string;
    name: string;
    location?: string;
  } | null;
  total_consumption_kwh: number;
  avg_daily_kwh: number;
  predicted_next_day_kwh: number;
  estimated_monthly_bill: number;
  currency_symbol: string;
  trend_pct: number;
  efficiency: EfficiencyScore;
  open_anomalies: number;
  active_model: {
    id: number;
    name: string;
    model_key: string;
    version: string;
    rmse: number | null;
    r2_score: number | null;
  } | null;
  timeline: TimelineEvent[];
}

export interface SeriesPoint {
  label: string;
  timestamp: string;
  consumption_kwh: number;
  temperature?: number | null;
  cost: number;
}

export interface ActualVsPredictedPoint {
  timestamp: string;
  actual_kwh: number;
  predicted_kwh: number;
}

export interface PeakAnalysisData {
  peak_hours: {
    hour: number;
    label: string;
    avg_kwh: number;
    is_peak_tariff: boolean;
  }[];
  peak_vs_offpeak: {
    peak_kwh: number;
    off_peak_kwh: number;
    peak_cost: number;
    off_peak_cost: number;
    currency_symbol: string;
    peak_window: string;
  };
  heatmap: {
    day: string;
    dow: number;
    hours: { hour: number; avg_kwh: number }[];
  }[];
  calendar: {
    date: string;
    kwh: number;
    intensity: number;
    cost: number;
  }[];
  weekday_vs_weekend: {
    hour: string;
    weekday_kwh: number;
    weekend_kwh: number;
  }[];
}

export interface MLModelItem {
  id: number;
  name: string;
  model_key: string;
  meter: number;
  meter_code: string;
  version: string;
  is_active: boolean;
  is_best: boolean;
  status: string;
  training_seconds: number;
  train_rows: number;
  test_rows: number;
  created_at: string;
  feature_importances?: { feature: string; importance_pct: number }[];
  evaluation?: {
    mae: number;
    rmse: number;
    r2_score: number;
    mape: number;
    cv_rmse: number;
    residual_std: number;
    actual_vs_predicted: ActualVsPredictedPoint[];
    evaluated_at: string;
  };
}

export interface PredictionRecord {
  id: number;
  timestamp: string;
  predicted_kwh: number;
  lower_bound_kwh: number;
  upper_bound_kwh: number;
  estimated_cost: number;
  is_peak_hour: boolean;
}

export interface PredictionBatch {
  id: number;
  meter: number;
  meter_code: string;
  ml_model: number;
  model_name: string;
  horizon: "24h" | "7d" | "30d";
  total_predicted_kwh: number;
  estimated_cost: number;
  tariff_rate_used: number;
  currency_symbol: string;
  peak_predicted_kwh: number;
  peak_timestamp: string;
  created_at: string;
  records: PredictionRecord[];
  historical_actuals?: { timestamp: string; actual_kwh: number }[];
}

export interface AnomalyItem {
  id: number;
  meter: number;
  meter_code: string;
  meter_name: string;
  timestamp: string;
  consumption_kwh: number;
  expected_min_kwh: number;
  expected_max_kwh: number;
  anomaly_score: number;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  category: string;
  explanation: string;
  is_resolved: boolean;
  detected_at: string;
}

export interface RecommendationItem {
  id: number;
  meter: number;
  meter_code: string;
  title: string;
  description: string;
  category: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  estimated_savings_kwh: number;
  estimated_savings_cost: number;
  rationale_metric: string;
  is_applied: boolean;
  created_at: string;
}

export interface ElectricityTariff {
  id: number;
  name: string;
  currency: string;
  currency_symbol: string;
  flat_rate_per_kwh: number;
  peak_rate_per_kwh: number;
  off_peak_rate_per_kwh: number;
  peak_start_hour: number;
  peak_end_hour: number;
  use_time_of_use: boolean;
  is_default: boolean;
  updated_at: string;
}

export interface UploadedDataset {
  id: number;
  name: string;
  uploaded_by_username: string;
  meter: number;
  meter_code: string;
  status: string;
  row_count: number;
  cleaned_rows: number;
  duplicates_removed: number;
  missing_filled: number;
  outlier_count: number;
  date_start: string | null;
  date_end: string | null;
  validation_summary: Record<string, unknown>;
  error_message: string;
  created_at: string;
}

export interface MeterComparisonSummary {
  meter_id: number;
  meter_code: string;
  name: string;
  meter_type: string;
  avg_daily_kwh: number;
  peak_kw: number;
  load_factor_pct: number;
  monthly_cost: number;
  open_anomalies: number;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  level: "INFO" | "WARNING" | "CRITICAL" | "SUCCESS";
  category: string;
  is_read: boolean;
  created_at: string;
}
