import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi, test, expect } from "vitest";
import ResourceForm from "./ResourceForm";
import { resources } from "./resourceDefinitions";
import { send } from "../../services/api";
vi.mock("../../services/api", () => ({
  api: vi.fn().mockResolvedValue([]),
  send: vi.fn().mockResolvedValue({}),
}));
test("editing a JDBC-projected asset retains calendar dates in valid HTML inputs and the update", async () => {
  const close = vi.fn();
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ResourceForm
        kind="assets"
        definition={resources.assets}
        record={{
          id: 200,
          version: 0,
          asset_tag: "RO-00200",
          type: "LAPTOP",
          manufacturer: "Example",
          model: "Model",
          serial_number: "SYNTHETIC",
          department_id: 1,
          status: "AVAILABLE",
          purchase_date: "2026-05-24T00:00:00Z",
          warranty_expiration: "2029-05-23T00:00:00Z",
        }}
        onClose={close}
      />
    </QueryClientProvider>,
  );
  expect(screen.getByLabelText("Purchase date")).toHaveValue("2026-05-24");
  expect(screen.getByLabelText("Warranty expiration")).toHaveValue(
    "2029-05-23",
  );
  await userEvent.click(screen.getByRole("button", { name: "Save asset" }));
  await waitFor(() =>
    expect(send).toHaveBeenCalledWith(
      "/assets/200",
      "PUT",
      expect.objectContaining({
        purchaseDate: "2026-05-24",
        warrantyExpiration: "2029-05-23",
      }),
    ),
  );
  await waitFor(() => expect(close).toHaveBeenCalled());
});
