import { describe, it, expect } from "vitest";
import { ticketSchema } from "./TicketForm";
const valid = {
  title: "Cannot connect to VPN",
  description: "The VPN client fails to connect after an update.",
  category: "Network",
  priority: "HIGH",
  status: "OPEN",
  assigneeId: "",
  resolution: "",
};
describe("Ticket input validation", () => {
  it("accepts a complete support request", () =>
    expect(ticketSchema.safeParse(valid).success).toBe(true));
  it("rejects vague subjects", () =>
    expect(ticketSchema.safeParse({ ...valid, title: "a" }).success).toBe(
      false,
    ));
  it("requires actionable descriptions", () =>
    expect(ticketSchema.safeParse({ ...valid, description: "" }).success).toBe(
      false,
    ));
  it("rejects unsupported statuses", () =>
    expect(
      ticketSchema.safeParse({ ...valid, status: "DELETED" }).success,
    ).toBe(false));
  it("bounds description length", () =>
    expect(
      ticketSchema.safeParse({ ...valid, description: "x".repeat(10001) })
        .success,
    ).toBe(false));
});
