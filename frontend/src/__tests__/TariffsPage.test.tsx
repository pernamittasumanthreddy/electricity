import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { TariffsProfilePage } from "../pages/TariffsProfilePage";

vi.mock("../services/api", () => ({
  api: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
  authApi: {
    getProfile: vi.fn().mockResolvedValue({ data: { id: 1, username: "user", role: "USER", profile: { organization: "Org", facility_name: "Tower" } } }),
    getNotifications: vi.fn().mockResolvedValue({ data: { results: [] } }),
  },
  energyApi: {
    getTariffs: vi.fn().mockResolvedValue({ data: { results: [] } }),
    getCostEstimate: vi.fn().mockResolvedValue({
      data: { daily_kwh: 100, daily_cost: 14, weekly_cost: 98, monthly_cost: 420, flat_monthly_cost: 450, potential_savings_monthly: 25, tariff: { currency_symbol: "$" } },
    }),
  },
}));

describe("TariffsProfilePage", () => {
  it("applies utility tariff preset when clicked", async () => {
    localStorage.setItem("access_token", "tok");
    render(
      <AuthProvider>
        <MemoryRouter>
          <TariffsProfilePage />
        </MemoryRouter>
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByRole("button", { name: "Night Saver" })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Night Saver" }));
    expect(screen.getByDisplayValue("Night Saver Plan")).toBeInTheDocument();
    localStorage.removeItem("access_token");
  });
});
