import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { DataTable } from "./DataTable";
import { Failure, Loading } from "./Feedback";
describe("Data states", () => {
  it("renders an empty state", () => {
    render(
      <DataTable
        rows={[]}
        columns={[]}
        total={0}
        page={0}
        onPage={() => {}}
        rowKey={() => 0}
      />,
    );
    expect(
      screen.getByText("No records match your filters."),
    ).toBeInTheDocument();
  });
  it("provides an accessible detail action", () => {
    const open = vi.fn();
    render(
      <DataTable
        rows={[{ id: 42, title: "VPN issue" }]}
        columns={[{ key: "title", title: "Subject", render: (r) => r.title }]}
        total={1}
        page={0}
        onPage={() => {}}
        rowKey={(r) => r.id}
        onOpen={open}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "View record 42" }));
    expect(open).toHaveBeenCalledWith({ id: 42, title: "VPN issue" });
  });
  it("offers retry after an API error", () => {
    const retry = vi.fn();
    render(<Failure error={new Error("Service unavailable")} retry={retry} />);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(retry).toHaveBeenCalledOnce();
  });
  it("marks pending content busy", () => {
    render(<Loading />);
    expect(screen.getByLabelText("Loading content")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });
});
