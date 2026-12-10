import { describe, it, expect, vi, afterEach } from "vitest";
import { api, send, ApiError, refreshCsrf, SESSION_EXPIRED } from "./api";
afterEach(() => vi.restoreAllMocks());
describe("API client", () => {
  it("signals session expiry without replaying an interrupted mutation", async () => {
    const expired = vi.fn();
    window.addEventListener(SESSION_EXPIRED, expired);
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ token: "test", headerName: "X-CSRF-TOKEN" }),
        ),
      )
      .mockResolvedValueOnce(new Response("{}", { status: 403 }))
      .mockResolvedValueOnce(new Response("{}", { status: 403 }));
    await refreshCsrf();
    await expect(
      send("/tickets/1", "PUT", { version: 0 }),
    ).rejects.toMatchObject({ status: 403 });
    expect(expired).toHaveBeenCalledOnce();
    expect(
      fetch.mock.calls.filter(([, options]) => options?.method === "PUT"),
    ).toHaveLength(1);
    window.removeEventListener(SESSION_EXPIRED, expired);
  });
  it("keeps a valid session after an authorization denial", async () => {
    const expired = vi.fn();
    window.addEventListener(SESSION_EXPIRED, expired);
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("{}", { status: 403 }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    await expect(api("/audit-events")).rejects.toMatchObject({ status: 403 });
    expect(expired).not.toHaveBeenCalled();
    window.removeEventListener(SESSION_EXPIRED, expired);
  });
  it("does not expose stale records after an expired read", async () => {
    const expired = vi.fn();
    window.addEventListener(SESSION_EXPIRED, expired);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("{}", { status: 401 }),
    );
    await expect(api("/tickets")).rejects.toMatchObject({ status: 401 });
    expect(expired).toHaveBeenCalledOnce();
    window.removeEventListener(SESSION_EXPIRED, expired);
  });
  it("surfaces structured server errors", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ detail: "Ticket changed" }), {
        status: 409,
      }),
    );
    await expect(api("/tickets/1")).rejects.toMatchObject({
      status: 409,
      message: "Ticket changed",
    });
  });
  it("attaches CSRF to mutations and preserves same-origin credentials", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ token: "csrf-test", headerName: "X-CSRF-TOKEN" }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    await refreshCsrf();
    await send("/auth/logout", "POST");
    expect(
      (fetch.mock.calls[1][1]?.headers as Headers).get("X-CSRF-TOKEN"),
    ).toBe("csrf-test");
    expect(fetch.mock.calls[1][1]?.credentials).toBe("same-origin");
  });
  it("handles empty success responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 204 }),
    );
    expect(await api("/empty")).toBeUndefined();
  });
  it("retains error status for route decisions", () =>
    expect(new ApiError(401, "Sign in").status).toBe(401));
});
