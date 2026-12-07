import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { LandingPage } from "../pages/LandingPage";
import { LoginPage } from "../pages/AuthPages";
import { DashboardPage } from "../pages/DashboardPage";
import { ForecastingPage } from "../pages/ForecastingPage";
import { AnomaliesRecommendationsPage } from "../pages/AnomaliesRecommendationsPage";
import { DatasetsPage } from "../pages/DatasetsPage";
import { TariffsProfilePage } from "../pages/TariffsProfilePage";
import { AdminPanelPage } from "../pages/AdminPanelPage";

const mocks = vi.hoisted(() => ({
  adminUser: {
    id: 1,
    username: "admin",
    email: "admin@gridmind.ai",
    first_name: "Grid",
    last_name: "Admin",
    role: "ADMIN" as const,
    is_active: true,
    date_joined: "2026-01-01T00:00:00Z",
    profile: {
      organization: "GridMind",
      facility_name: "HQ Tower",
      phone: "",
      timezone: "UTC",
      alert_threshold_pct: 20,
      monthly_budget_limit: 1500,
      updated_at: "2026-01-01T00:00:00Z",
    },
  },
}));

vi.mock("../services/api", () => ({
  api: {
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  },
  authApi: {
    getProfile: vi.fn().mockResolvedValue({ data: mocks.adminUser }),
    getNotifications: vi.fn().mockResolvedValue({ data: { results: [] } }),
    getUsers: vi.fn().mockResolvedValue({ data: { results: [mocks.adminUser] } }),
    login: vi.fn(),
  },
  energyApi: {
    getMeters: vi.fn().mockResolvedValue({
      data: {
        results: [
          {
            id: 1,
            meter_code: "MTR-HQ-01",
            name: "HQ Tower",
            location: "Sector A",
            meter_type: "COMMERCIAL",
            capacity_kw: 250,
            is_active: true,
            record_count: 2160,
          },
        ],
      },
    }),
    getTariffs: vi.fn().mockResolvedValue({
      data: {
        results: [
          {
            id: 1,
            name: "Standard TOU",
            currency: "USD",
            currency_symbol: "$",
            flat_rate_per_kwh: 0.14,
            peak_rate_per_kwh: 0.22,
            off_peak_rate_per_kwh: 0.09,
            peak_start_hour: 17,
            peak_end_hour: 21,
            use_time_of_use: true,
            is_default: true,
            updated_at: "2026-01-01T00:00:00Z",
          },
        ],
      },
    }),
    getCostEstimate: vi.fn().mockResolvedValue({
      data: {
        daily_kwh: 1400,
        daily_cost: 175,
        weekly_cost: 1225,
        monthly_cost: 5250,
        flat_monthly_cost: 5880,
        potential_savings_monthly: 210,
        tariff: { currency_symbol: "$" },
      },
    }),
    getRecords: vi.fn().mockResolvedValue({ data: { results: [], next: null } }),
  },
  analyticsApi: {
    getPublicPreview: vi.fn().mockResolvedValue({
      data: {
        total_records_analyzed: 4320,
        models_evaluated: 8,
        best_model_accuracy_pct: 92.6,
        best_model_mae_kwh: 2.2,
        best_model_name: "Random Forest Regressor",
        anomalies_detected: 5,
        series: [{ hour: "12:00", actual_kwh: 75, predicted_kwh: 74 }],
      },
    }),
    getOverview: vi.fn().mockResolvedValue({
      data: {
        meter: { id: 1, meter_code: "MTR-HQ-01", name: "HQ Tower" },
        total_consumption_kwh: 128766.55,
        avg_daily_kwh: 1430.7,
        predicted_next_day_kwh: 1412.2,
        estimated_monthly_bill: 5309.75,
        currency_symbol: "$",
        trend_pct: -2.4,
        efficiency: { score: 80, grade: "B", load_factor: 76, baseload_efficiency: 82, anomaly_health: 88, predictability: 92 },
        open_anomalies: 5,
        active_model: { id: 1, name: "Random Forest Regressor", model_key: "random_forest", version: "v1", rmse: 4.9, r2_score: 0.891 },
        timeline: [],
      },
    }),
    getSeries: vi.fn().mockResolvedValue({ data: { series: [], actual_vs_predicted: [] } }),
    getPeakAnalysis: vi.fn().mockResolvedValue({
      data: {
        peak_hours: [],
        peak_vs_offpeak: { peak_kwh: 1000, off_peak_kwh: 3000, peak_cost: 220, off_peak_cost: 270, currency_symbol: "$", peak_window: "17:00–21:00" },
        heatmap: [],
        calendar: [],
        weekday_vs_weekend: [],
      },
    }),
    getAdminSummary: vi.fn().mockResolvedValue({
      data: { total_users: 3, total_meters: 2, total_records: 4320, trained_models: 8, open_anomalies: 5 },
    }),
  },
  forecastingApi: {
    getModels: vi.fn().mockResolvedValue({
      data: {
        results: [
          {
            id: 1,
            name: "Random Forest Regressor",
            model_key: "random_forest",
            meter: 1,
            meter_code: "MTR-HQ-01",
            version: "v1",
            is_active: true,
            is_best: true,
            status: "READY",
            training_seconds: 1.2,
            train_rows: 1600,
            test_rows: 400,
            created_at: "2026-01-01T00:00:00Z",
            evaluation: { mae: 3.1, rmse: 4.9, r2_score: 0.891, mape: 4.2, cv_rmse: 5.1, residual_std: 4.5, actual_vs_predicted: [], evaluated_at: "2026-01-01T00:00:00Z" },
          },
        ],
      },
    }),
    getHistory: vi.fn().mockResolvedValue({ data: { results: [] } }),
    predict: vi.fn().mockResolvedValue({
      data: {
        id: 1,
        meter: 1,
        meter_code: "MTR-HQ-01",
        ml_model: 1,
        model_name: "Random Forest Regressor",
        horizon: "24h",
        total_predicted_kwh: 1412.5,
        estimated_cost: 192.4,
        tariff_rate_used: 0.14,
        currency_symbol: "$",
        peak_predicted_kwh: 88.2,
        peak_timestamp: "2026-01-02T15:00:00Z",
        created_at: "2026-01-01T00:00:00Z",
        records: [],
        historical_actuals: [],
      },
    }),
  },
  anomaliesApi: { list: vi.fn().mockResolvedValue({ data: { results: [] } }) },
  recommendationsApi: { list: vi.fn().mockResolvedValue({ data: { results: [] } }) },
  datasetsApi: { list: vi.fn().mockResolvedValue({ data: { results: [] } }) },
  reportsApi: { downloadCsv: vi.fn(), downloadPdf: vi.fn() },
}));

describe("Smart Energy Consumption Prediction UI", () => {
  it("renders landing page hero headline and primary CTAs", () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText(/POWER YOUR FUTURE WITH/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Explore Platform/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Discover How It Works/i })).toBeInTheDocument();
  });

  it("renders login form and demo role buttons", () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByRole("heading", { name: /Sign In/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Enter Control Center/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Admin" })).toBeInTheDocument();
  });

  it("renders Dashboard, Forecasting, Anomalies, Datasets, Tariffs, and Admin pages", async () => {
    localStorage.setItem("access_token", "test-token");
    const pages = [
      { Comp: DashboardPage, heading: /Energy Intelligence Hub/i },
      { Comp: ForecastingPage, heading: /ML Forecasting & Model Lab/i },
      { Comp: AnomaliesRecommendationsPage, heading: /Anomalies & Energy Insights/i },
      { Comp: DatasetsPage, heading: /Dataset Upload & ETL Pipeline/i },
      { Comp: TariffsProfilePage, heading: /Tariffs, Cost Estimation & Profile/i },
      { Comp: AdminPanelPage, heading: /Administrator Control Center/i },
    ];

    for (const { Comp, heading } of pages) {
      const { unmount } = render(
        <AuthProvider>
          <MemoryRouter>
            <Comp />
          </MemoryRouter>
        </AuthProvider>
      );
      await waitFor(() => {
        expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
      });
      unmount();
    }
    localStorage.removeItem("access_token");
  });
});
