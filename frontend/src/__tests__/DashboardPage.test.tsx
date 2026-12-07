import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { DashboardPage } from "../pages/DashboardPage";

vi.mock("../services/api", () => ({
  api: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
  authApi: {
    getProfile: vi.fn().mockResolvedValue({ data: { id: 1, username: "analyst", role: "ANALYST" } }),
    getNotifications: vi.fn().mockResolvedValue({ data: { results: [] } }),
  },
  energyApi: {
    getMeters: vi.fn().mockResolvedValue({ data: { results: [{ id: 1, meter_code: "MTR-1", name: "HQ" }] } }),
    getRecords: vi.fn().mockResolvedValue({ data: { results: [], next: null } }),
  },
  analyticsApi: {
    getOverview: vi.fn().mockResolvedValue({
      data: {
        meter: { id: 1, meter_code: "MTR-1", name: "HQ" },
        total_consumption_kwh: 5000,
        avg_daily_kwh: 200,
        predicted_next_day_kwh: 210,
        estimated_monthly_bill: 850,
        currency_symbol: "$",
        trend_pct: -1.5,
        efficiency: { score: 85, grade: "A", load_factor: 80, baseload_efficiency: 85, anomaly_health: 95, predictability: 90 },
        open_anomalies: 0,
        active_model: { id: 1, name: "XGBoost", model_key: "xgboost", version: "v1", rmse: 3.1, r2_score: 0.91 },
        timeline: [],
      },
    }),
    getSeries: vi.fn().mockResolvedValue({ data: { series: [], actual_vs_predicted: [] } }),
    getPeakAnalysis: vi.fn().mockResolvedValue({
      data: { peak_hours: [], peak_vs_offpeak: { peak_kwh: 100, off_peak_kwh: 300, peak_cost: 22, off_peak_cost: 27, currency_symbol: "$", peak_window: "17:00–21:00" }, heatmap: [], calendar: [], weekday_vs_weekend: [] },
    }),
  },
  reportsApi: { downloadCsv: vi.fn(), downloadPdf: vi.fn() },
}));

describe("DashboardPage", () => {
  it("switches chart granularity pills cleanly", async () => {
    localStorage.setItem("access_token", "tok");
    render(
      <AuthProvider>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByText(/Energy Intelligence Hub/i)).toBeInTheDocument());
    const weeklyBtn = screen.getByRole("button", { name: "weekly" });
    fireEvent.click(weeklyBtn);
    expect(weeklyBtn.className).toContain("bg-[#B7F56A]");
    localStorage.removeItem("access_token");
  });
});
