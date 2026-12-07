import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { AnomaliesRecommendationsPage } from "../pages/AnomaliesRecommendationsPage";

vi.mock("../services/api", () => ({
  api: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
  authApi: {
    getProfile: vi.fn().mockResolvedValue({ data: { id: 1, username: "user", role: "USER" } }),
    getNotifications: vi.fn().mockResolvedValue({ data: { results: [] } }),
  },
  energyApi: {
    getMeters: vi.fn().mockResolvedValue({ data: { results: [{ id: 1, meter_code: "MTR-1", name: "HQ" }] } }),
  },
  anomaliesApi: {
    list: vi.fn().mockResolvedValue({
      data: {
        results: [
          { id: 1, meter: 1, meter_code: "MTR-1", meter_name: "HQ", timestamp: "2026-01-01T02:00:00Z", consumption_kwh: 180, expected_min_kwh: 30, expected_max_kwh: 60, anomaly_score: 0.2, severity: "CRITICAL", category: "NIGHTTIME_SURGE", explanation: "Nighttime surge detected", is_resolved: false, detected_at: "2026-01-01T02:05:00Z" },
        ],
      },
    }),
  },
  recommendationsApi: { list: vi.fn().mockResolvedValue({ data: { results: [] } }) },
}));

describe("AnomaliesRecommendationsPage", () => {
  it("filters anomalies by severity pill", async () => {
    localStorage.setItem("access_token", "tok");
    render(
      <AuthProvider>
        <MemoryRouter>
          <AnomaliesRecommendationsPage />
        </MemoryRouter>
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByText(/Nighttime surge detected/i)).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "LOW" }));
    expect(screen.queryByText(/Nighttime surge detected/i)).not.toBeInTheDocument();
    localStorage.removeItem("access_token");
  });
});
