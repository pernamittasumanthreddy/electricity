import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { TelemetryTable } from "../components/TelemetryTable";

vi.mock("../services/api", () => ({
  api: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
  energyApi: {
    getRecords: vi.fn().mockResolvedValue({
      data: {
        results: [
          {
            id: 1,
            meter_code: "MTR-HQ-01",
            timestamp: "2026-01-01T10:00:00Z",
            consumption_kwh: 64.5,
            temperature: 21.5,
            humidity: 48.0,
            is_weekend: false,
          },
        ],
        next: null,
      },
    }),
  },
}));

const Bomb = () => {
  throw new Error("Simulated crash");
};

describe("ErrorBoundary and TelemetryTable", () => {
  it("catches child exceptions cleanly in ErrorBoundary", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>
    );
    expect(screen.getByText(/Interface Recovery Mode/i)).toBeInTheDocument();
    expect(screen.getByText(/Simulated crash/i)).toBeInTheDocument();
    spy.mockRestore();
  });

  it("renders paginated meter telemetry rows", async () => {
    render(<TelemetryTable meterId={1} />);
    await waitFor(() => expect(screen.getByText("64.5 kWh")).toBeInTheDocument());
    expect(screen.getByText("21.5°C")).toBeInTheDocument();
  });
});
