import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { MeterComparisonPage } from "../pages/MeterComparisonPage";

vi.mock("../services/api", () => ({
  api: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
  authApi: {
    getProfile: vi.fn().mockResolvedValue({ data: { id: 1, username: "analyst", role: "ANALYST" } }),
    getNotifications: vi.fn().mockResolvedValue({ data: { results: [] } }),
  },
  analyticsApi: {
    compareMeters: vi.fn().mockResolvedValue({
      data: {
        currency_symbol: "$",
        meters: [
          { meter_id: 1, meter_code: "MTR-HQ-01", name: "HQ Tower", meter_type: "COMMERCIAL", avg_daily_kwh: 1400, peak_kw: 92.4, load_factor_pct: 68.5, monthly_cost: 5200, open_anomalies: 2 },
          { meter_id: 2, meter_code: "MTR-LAB-02", name: "Research Lab", meter_type: "INDUSTRIAL", avg_daily_kwh: 920, peak_kw: 58.1, load_factor_pct: 74.2, monthly_cost: 3400, open_anomalies: 0 },
        ],
        hourly_overlay: [{ hour: "00:00", "MTR-HQ-01": 44.2, "MTR-LAB-02": 31.0 }],
      },
    }),
  },
}));

describe("MeterComparisonPage", () => {
  it("renders side-by-side meter cards and 24h overlay heading", async () => {
    localStorage.setItem("access_token", "tok");
    render(
      <AuthProvider>
        <MemoryRouter>
          <MeterComparisonPage />
        </MemoryRouter>
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByText("HQ Tower")).toBeInTheDocument());
    expect(screen.getByText("Research Lab")).toBeInTheDocument();
    expect(screen.getByText(/24-Hour Overlaid Demand Profile/i)).toBeInTheDocument();
    localStorage.removeItem("access_token");
  });
});
