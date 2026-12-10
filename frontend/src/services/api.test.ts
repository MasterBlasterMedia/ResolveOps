import { describe, it, expect, vi, afterEach } from "vitest";
import { api, send, ApiError, refreshCsrf } from "./api";
afterEach(() => vi.restoreAllMocks());
describe("API client", () => {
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
