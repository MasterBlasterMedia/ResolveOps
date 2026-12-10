import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionContext } from "../hooks/useSession";
import Shell from "./Shell";
import type { Role } from "../types/domain";
vi.mock("../services/api", () => ({
  api: vi.fn().mockResolvedValue([]),
  send: vi.fn(),
  refreshCsrf: vi.fn(),
}));
function show(role: Role) {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter>
        <SessionContext.Provider
          value={{
            id: 14,
            email: "test@example.test",
            displayName: "Test User",
            role,
            departmentId: 1,
          }}
        >
          <Shell dark={false} toggleTheme={() => {}}>
            <p>Workspace content</p>
          </Shell>
        </SessionContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
describe("Permission-aware navigation", () => {
  it("limits employees to their workspace features", () => {
    show("EMPLOYEE");
    expect(
      screen.getByRole("link", { name: "Support tickets" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Reports & analytics" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Employees" }),
    ).not.toBeInTheDocument();
  });
  it("shows management reporting and audit navigation", () => {
    show("MANAGER");
    expect(
      screen.getByRole("link", { name: "Reports & analytics" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Audit log" })).toBeInTheDocument();
  });
  it("clearly labels the restricted recruiter workspace", () => {
    show("DEMO");
    expect(screen.getByText(/Read-only access/)).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Audit log" }),
    ).not.toBeInTheDocument();
  });
});
