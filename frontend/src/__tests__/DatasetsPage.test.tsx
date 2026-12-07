import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { DatasetsPage } from "../pages/DatasetsPage";

vi.mock("../services/api", () => ({
  api: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
  authApi: {
    getProfile: vi.fn().mockResolvedValue({ data: { id: 1, username: "analyst", role: "ANALYST" } }),
    getNotifications: vi.fn().mockResolvedValue({ data: { results: [] } }),
  },
  energyApi: { getMeters: vi.fn().mockResolvedValue({ data: { results: [{ id: 1, meter_code: "MTR-1", name: "HQ" }] } }) },
  datasetsApi: {
    list: vi.fn().mockResolvedValue({
      data: { results: [{ id: 1, name: "Q1 Telemetry", meter_code: "MTR-1", status: "COMPLETED", cleaned_rows: 720, duplicates_removed: 2, outlier_count: 3 }] },
    }),
  },
}));

describe("DatasetsPage", () => {
  it("displays ingested dataset metrics", async () => {
    localStorage.setItem("access_token", "tok");
    render(
      <AuthProvider>
        <MemoryRouter>
          <DatasetsPage />
        </MemoryRouter>
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByText("Q1 Telemetry")).toBeInTheDocument());
    expect(screen.getByText("720")).toBeInTheDocument();
    localStorage.removeItem("access_token");
  });
});
