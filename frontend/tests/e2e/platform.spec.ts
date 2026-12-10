import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
async function demo(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore Live Demo" }).click();
  await expect(
    page.getByRole("heading", { name: "Operations overview" }),
  ).toBeVisible();
  await expect(
    page.getByText("Ticket activity", { exact: true }),
  ).toBeVisible();
}
async function select(page: Page, label: string, option: string) {
  await page.getByLabel(label, { exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
test("recruiter demo navigation, data, read-only protection and accessibility", async ({
  page,
}, info) => {
  await demo(page);
  await expect(page.getByText("Open tickets", { exact: true })).toBeVisible();
  const a11y = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(a11y.violations).toEqual([]);
  if (info.project.name === "chromium") {
    mkdirSync("../docs/screenshots", { recursive: true });
    await page.screenshot({
      path: "../docs/screenshots/dashboard.png",
      fullPage: true,
    });
  }
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  const darkAccessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(darkAccessibility.violations).toEqual([]);
  if (info.project.name === "chromium")
    await page.screenshot({
      path: "../docs/screenshots/dashboard-dark.png",
      fullPage: true,
    });
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await page
    .getByRole("link", { name: "Support tickets", exact: true })
    .click();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "New ticket", exact: true }),
  ).toHaveCount(0);
  await page
    .getByLabel("Search tickets", { exact: true })
    .fill("Unable to connect to the corporate VPN");
  await expect(
    page
      .getByRole("cell", {
        name: "Unable to connect to the corporate VPN",
        exact: false,
      })
      .first(),
  ).toBeVisible();
  const csrf = (await (await page.request.get("/api/v1/auth/csrf")).json()) as {
    token: string;
  };
  const denial = await page.request.post("/api/v1/tickets", {
    headers: { "X-CSRF-TOKEN": csrf.token },
    data: {
      title: "Visitor mutation denied",
      description: "This must never be persisted",
      priority: "LOW",
      category: "Other",
    },
  });
  expect(denial.status()).toBe(403);
  if (info.project.name === "chromium")
    await page.screenshot({
      path: "../docs/screenshots/tickets.png",
      fullPage: true,
    });
  await page.getByRole("link", { name: "IT assets", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "IT asset inventory" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Knowledge base", exact: true }).click();
  await page.getByRole("button", { name: "Read article" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page
    .getByRole("link", { name: "Reports & analytics", exact: true })
    .click();
  await page.getByLabel("From date").fill("2026-01-01");
  await page.getByLabel("To date").fill("2026-12-31");
  await expect(page.getByLabel("From date")).toHaveValue("2026-01-01");
  await expect(page.getByLabel("To date")).toHaveValue("2026-12-31");
  await expect(
    page.getByRole("heading", { name: "Incidents", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Export report" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(
    page.getByRole("button", { name: "Explore Live Demo" }),
  ).toBeVisible();
});
test("operator creates, assigns, resolves tickets and manages incident, asset and article workflows", async ({
  page,
}, info) => {
  const password = process.env.ADMIN_PASSWORD;
  if (!password)
    throw new Error(
      "ADMIN_PASSWORD must be configured for the operator E2E suite",
    );
  await page.goto("/");
  await page
    .getByLabel("Email address")
    .fill(process.env.ADMIN_EMAIL ?? "admin@resolveops.test");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Operations overview" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Support tickets", exact: true })
    .click();
  await page.getByRole("button", { name: "New ticket", exact: true }).click();
  const title = `E2E ${info.project.name} ${Date.now()} VPN recovery`;
  await page.getByLabel("Ticket title").fill(title);
  await page
    .getByLabel("Description", { exact: true })
    .fill("Verify the VPN connection and restore access to the workspace.");
  await page
    .getByRole("button", { name: "Create ticket", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await page.getByRole("button", { name: "Edit ticket", exact: true }).click();
  await select(page, "Status", "Assigned");
  await select(page, "Assigned technician", "Morgan Rivera");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Edit ticket", exact: true }).click();
  await select(page, "Status", "In Progress");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByLabel("Add a public comment")
    .fill(
      "Confirmed connectivity issue and applied the approved configuration.",
    );
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(
    page.getByText(
      "Confirmed connectivity issue and applied the approved configuration.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Edit ticket", exact: true }).click();
  await select(page, "Status", "Resolved");
  await page
    .getByLabel("Resolution details")
    .fill(
      "Restored connectivity and verified successful sign-in with the requester.",
    );
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByText("Resolution recorded", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Incidents", exact: true }).click();
  await page.getByRole("button", { name: "New incident", exact: true }).click();
  await page
    .getByLabel("Title", { exact: true })
    .fill(`E2E incident ${info.project.name} ${Date.now()}`);
  await page
    .getByLabel("Description", { exact: true })
    .fill("Monitoring detected increased gateway latency.");
  await select(page, "Incident owner", "Morgan Rivera");
  await page.getByLabel("Affected systems").fill("VPN gateway");
  await page.getByRole("button", { name: "Save incident" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: /View record/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Escalate incident" }).click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "IT assets", exact: true }).click();
  await page.getByRole("button", { name: "New asset", exact: true }).click();
  const tag = `E2E-${info.project.name}-${Date.now()}`;
  await page.getByLabel("Asset tag", { exact: true }).fill(tag);
  await page.getByLabel("Manufacturer", { exact: true }).fill("Synthetic");
  await page.getByLabel("Model", { exact: true }).fill("Test laptop");
  await page.getByLabel("Serial number").fill(tag);
  await select(page, "Department", "IT Operations");
  await select(page, "Assigned employee", "Morgan Chen");
  await select(page, "Asset status", "Assigned");
  await page.getByLabel("Purchase date").fill("2026-01-01");
  await page.getByRole("button", { name: "Save asset" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("cell", { name: tag, exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Knowledge base", exact: true }).click();
  await page.getByRole("button", { name: "New article" }).click();
  const article = `E2E recovery guide ${info.project.name} ${Date.now()}`;
  await page.getByLabel("Article title").fill(article);
  await page.getByLabel("Category", { exact: true }).fill("Troubleshooting");
  await select(page, "Publication status", "Published");
  await page
    .getByLabel("Article content (plain text)")
    .fill(
      "Confirm service status. Restart the approved client. Verify connectivity.",
    );
  await page.getByRole("button", { name: "Save article" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: article })).toBeVisible();
});
test("mobile navigation and independent read-only visitor sessions", async ({
  page,
  browser,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await demo(page);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("link", { name: "Support tickets", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Support tickets" }),
  ).toBeVisible();
  const second = await browser.newContext();
  const secondPage = await second.newPage();
  await demo(secondPage);
  const firstCookies = await page.context().cookies();
  const secondCookies = await second.cookies();
  expect(firstCookies.find((c) => c.name === "SESSION")?.value).not.toBe(
    secondCookies.find((c) => c.name === "SESSION")?.value,
  );
  if (info.project.name === "chromium")
    await page.screenshot({
      path: "../docs/screenshots/mobile.png",
      fullPage: true,
    });
  await second.close();
});
