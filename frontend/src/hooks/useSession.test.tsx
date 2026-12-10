import { renderHook } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { useSession, SessionContext } from "./useSession";
describe("Session context", () => {
  it("returns the authenticated identity", () => {
    const user = {
      id: 14,
      email: "employee@example.test",
      displayName: "Synthetic Employee",
      role: "EMPLOYEE" as const,
      departmentId: 1,
    };
    const { result } = renderHook(useSession, {
      wrapper: ({ children }) => (
        <SessionContext.Provider value={user}>
          {children}
        </SessionContext.Provider>
      ),
    });
    expect(result.current).toEqual(user);
  });
  it("fails explicitly outside a provider", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(useSession)).toThrow("Session provider is missing");
    error.mockRestore();
  });
});
