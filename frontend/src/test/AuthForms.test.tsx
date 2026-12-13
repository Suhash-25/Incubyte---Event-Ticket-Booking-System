import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { AuthProvider } from "../contexts/AuthContext";
import { LoginPage } from "../pages/LoginPage";
import { RegisterPage } from "../pages/RegisterPage";
import { api } from "../services/api";

describe("Authentication Forms and Password Visibility", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("toggles password visibility, validates empty login, and submits credentials", async () => {
    const loginSpy = vi.spyOn(api, "login").mockResolvedValue({
      access_token: "jwt-token",
      token_type: "bearer",
      user: {
        id: 1,
        full_name: "Priya Nair",
        email: "priya@example.com",
        role: "USER",
        created_at: new Date().toISOString(),
      },
    });

    const user = userEvent.setup();
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );

    const passwordInput = screen.getByLabelText(/^password$/i) as HTMLInputElement;
    expect(passwordInput.type).toBe("password");

    await user.click(screen.getByRole("button", { name: /show password/i }));
    expect(passwordInput.type).toBe("text");

    await user.click(screen.getByRole("button", { name: /hide password/i }));
    expect(passwordInput.type).toBe("password");

    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/please enter both/i);

    await user.type(screen.getByLabelText(/email address/i), "priya@example.com");
    await user.type(passwordInput, "Password123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith({
        email: "priya@example.com",
        password: "Password123!",
      });
    });
  });

  it("validates registration form, toggles password visibility, and submits", async () => {
    const registerSpy = vi.spyOn(api, "register").mockResolvedValue({
      id: 2,
      full_name: "Ananya Sharma",
      email: "ananya@example.com",
      role: "USER",
      created_at: new Date().toISOString(),
    });

    const user = userEvent.setup();
    render(
      <AuthProvider>
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      </AuthProvider>
    );

    const passInput = screen.getByLabelText(/^password$/i) as HTMLInputElement;
    const confirmInput = screen.getByLabelText(/^confirm password$/i) as HTMLInputElement;

    await user.click(screen.getByRole("button", { name: /^show password$/i }));
    expect(passInput.type).toBe("text");
    await user.click(screen.getByRole("button", { name: /show confirm password/i }));
    expect(confirmInput.type).toBe("text");

    await user.type(screen.getByLabelText(/full name/i), "Ananya Sharma");
    await user.type(screen.getByLabelText(/email address/i), "ananya@example.com");
    await user.type(passInput, "short");
    await user.type(confirmInput, "short");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(/at least 8 characters/i);

    await user.clear(passInput);
    await user.clear(confirmInput);
    await user.type(passInput, "Password123!");
    await user.type(confirmInput, "Mismatch123!");
    await user.click(screen.getByRole("button", { name: /create account/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/passwords do not match/i);

    await user.clear(confirmInput);
    await user.type(confirmInput, "Password123!");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledWith({
        full_name: "Ananya Sharma",
        email: "ananya@example.com",
        password: "Password123!",
      });
    });
  });
});
