import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ForgotPasswordPage, LoginPage, RegisterPage } from "../pages/AuthPages";

vi.mock("../services/api", () => ({
  api: { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } },
  authApi: { getProfile: vi.fn().mockRejectedValue(new Error("anon")) },
}));

describe("AuthPages", () => {
  it("quick-fills analyst demo credentials on LoginPage", () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Analyst" }));
    expect(screen.getByPlaceholderText(/admin or analyst/i)).toHaveValue("analyst");
  });

  it("renders RegisterPage and ForgotPasswordPage", () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByRole("heading", { name: /Create Account/i })).toBeInTheDocument();

    render(
      <AuthProvider>
        <MemoryRouter>
          <ForgotPasswordPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByRole("heading", { name: /Password Recovery/i })).toBeInTheDocument();
  });
});
