import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { LandingPage } from "../pages/LandingPage";

vi.mock("../services/api", () => ({
  api: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
  authApi: { getProfile: vi.fn().mockRejectedValue(new Error("anon")) },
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
  },
}));

describe("LandingPage", () => {
  it("renders all key sections and toggles telemetry mode", () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText(/How Our Prediction Engine Works/i)).toBeInTheDocument();
    expect(screen.getByText(/Four Forecasting Engines/i)).toBeInTheDocument();
    const forecastBtn = screen.getByRole("button", { name: /Predicted Load Curve/i });
    fireEvent.click(forecastBtn);
    expect(forecastBtn.className).toContain("bg-[#B7F56A]");
  });
});
