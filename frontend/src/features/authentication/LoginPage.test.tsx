import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi, describe, it, expect } from "vitest";
import LoginPage, { loginSchema } from "./LoginPage";
describe("Authentication form", () => {
  it("validates email and password before network access", async () => {
    const fetch = vi.spyOn(globalThis, "fetch");
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LoginPage />
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() =>
      expect(
        screen.getByText("Enter a valid email address"),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockRestore();
  });
  it("offers a no-account read-only demo", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LoginPage />
      </QueryClientProvider>,
    );
    expect(
      screen.getByRole("button", { name: "Explore Live Demo" }),
    ).toBeEnabled();
    expect(
      screen.getByText(/Read-only synthetic workspace/),
    ).toBeInTheDocument();
  });
  it("rejects malformed addresses", () => {
    expect(
      loginSchema.safeParse({ email: "bad", password: "value" }).success,
    ).toBe(false);
  });
});
