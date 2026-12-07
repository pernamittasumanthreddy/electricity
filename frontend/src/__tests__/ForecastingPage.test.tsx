import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ForecastingPage } from "../pages/ForecastingPage";

vi.mock("../services/api", () => ({
  api: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
  authApi: {
    getProfile: vi.fn().mockResolvedValue({ data: { id: 1, username: "analyst", role: "ANALYST" } }),
    getNotifications: vi.fn().mockResolvedValue({ data: { results: [] } }),
  },
  energyApi: {
    getMeters: vi.fn().mockResolvedValue({ data: { results: [{ id: 1, meter_code: "MTR-1", name: "HQ" }] } }),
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
            meter_code: "MTR-1",
            version: "v1",
            is_active: true,
            is_best: true,
            status: "READY",
            training_seconds: 1.1,
            train_rows: 1000,
            test_rows: 200,
            created_at: "2026-01-01T00:00:00Z",
            feature_importances: [{ feature: "lag_24", importance_pct: 42.5 }],
            evaluation: { mae: 2.5, rmse: 3.4, r2_score: 0.91, mape: 3.8, cv_rmse: 3.6, residual_std: 3.2, actual_vs_predicted: [], evaluated_at: "2026-01-01T00:00:00Z" },
          },
        ],
      },
    }),
    getHistory: vi.fn().mockResolvedValue({ data: { results: [] } }),
    predict: vi.fn().mockResolvedValue({
      data: { id: 1, meter: 1, meter_code: "MTR-1", ml_model: 1, model_name: "Random Forest Regressor", horizon: "24h", total_predicted_kwh: 1200, estimated_cost: 160, tariff_rate_used: 0.14, currency_symbol: "$", peak_predicted_kwh: 80, peak_timestamp: "2026-01-02T15:00:00Z", created_at: "2026-01-01T00:00:00Z", records: [], historical_actuals: [] },
    }),
  },
}));

describe("ForecastingPage", () => {
  it("renders feature drivers and allows selecting 7D horizon", async () => {
    localStorage.setItem("access_token", "tok");
    render(
      <AuthProvider>
        <MemoryRouter>
          <ForecastingPage />
        </MemoryRouter>
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByText(/Top ML Feature Drivers/i)).toBeInTheDocument());
    expect(screen.getByText("lag_24")).toBeInTheDocument();
    const btn7d = screen.getByRole("button", { name: /Next 7D/i });
    fireEvent.click(btn7d);
    expect(btn7d.className).toContain("bg-[#B7F56A]");
    localStorage.removeItem("access_token");
  });
});
