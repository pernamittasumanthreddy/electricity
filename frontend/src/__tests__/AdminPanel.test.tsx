import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { AdminPanelPage } from "../pages/AdminPanelPage";

vi.mock("../services/api", () => ({
  api: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
  authApi: {
    getProfile: vi.fn().mockResolvedValue({ data: { id: 1, username: "admin", role: "ADMIN" } }),
    getNotifications: vi.fn().mockResolvedValue({ data: { results: [] } }),
    getUsers: vi.fn().mockResolvedValue({ data: { results: [{ id: 1, username: "admin", email: "admin@gridmind.ai", role: "ADMIN", is_active: true }] } }),
  },
  analyticsApi: {
    getAdminSummary: vi.fn().mockResolvedValue({ data: { total_users: 3, total_meters: 2, total_records: 4320, trained_models: 8, open_anomalies: 5 } }),
  },
  forecastingApi: { getModels: vi.fn().mockResolvedValue({ data: { results: [] } }) },
  datasetsApi: { list: vi.fn().mockResolvedValue({ data: { results: [] } }) },
  anomaliesApi: { list: vi.fn().mockResolvedValue({ data: { results: [] } }) },
}));

describe("AdminPanelPage", () => {
  it("renders system KPI summary and user table", async () => {
    localStorage.setItem("access_token", "tok");
    render(
      <AuthProvider>
        <MemoryRouter>
          <AdminPanelPage />
        </MemoryRouter>
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByText(/User & Role Management/i)).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText("4,320")).toBeInTheDocument());
    localStorage.removeItem("access_token");
  });
});
