import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
async function enter(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore Live Demo" }).click();
  await expect(
    page.getByRole("heading", { name: "Operations overview" }),
  ).toBeVisible();
}
async function choose(page: Page, label: string, option: string) {
  await page.getByLabel(label, { exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(page.locator(".MuiMenu-root")).toHaveCount(0);
}
test("anonymous introduction, documentation, API reference and keyboard entry", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "One workspace for every service decision.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Technical documentation" }),
  ).toHaveAttribute("href", "/project-docs/index.html");
  expect((await page.request.get("/project-docs/index.html")).status()).toBe(
    200,
  );
  expect((await page.request.get("/project-docs/DECISIONS.txt")).status()).toBe(
    200,
  );
  expect((await page.request.get("/v3/api-docs")).status()).toBe(200);
  const a11y = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(a11y.violations).toEqual([]);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Explore Live Demo" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Operations overview" }),
  ).toBeVisible();
});
test("responsive workspace at seven widths and keyboard-scrollable tables", async ({
  page,
}) => {
  await enter(page);
  for (const width of [375, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    if (width <= 900)
      await page.getByRole("button", { name: "Open navigation" }).click();
    await page
      .getByRole("link", { name: "Support tickets", exact: true })
      .click();
    await expect(page.getByRole("table")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    const table = page.getByRole("region", { name: "Scrollable records" });
    await table.focus();
    await expect(table).toBeFocused();
    if (width < 650) {
      await page.keyboard.press("End");
      await expect
        .poll(() => table.evaluate((e) => e.scrollWidth > e.clientWidth))
        .toBe(true);
    }
    if (width <= 900)
      await page.getByRole("button", { name: "Open navigation" }).click();
    await page.getByRole("link", { name: "Overview", exact: true }).click();
  }
});
test("expired sessions remove cached data and recover with a new demo session", async ({
  page,
}) => {
  await enter(page);
  await page.context().clearCookies();
  await page
    .getByRole("link", { name: "Support tickets", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Explore Live Demo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Support tickets" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Explore Live Demo" }).click();
  await expect(
    page.getByRole("heading", { name: "Support tickets" }),
  ).toBeVisible();
});
test("global search resets pagination and disconnected reads show a retry", async ({
  page,
}) => {
  await enter(page);
  await page
    .getByRole("link", { name: "Support tickets", exact: true })
    .click();
  await page.getByRole("button", { name: "Go to next page" }).click();
  await expect(page).toHaveURL(/page=1/);
  await page.getByLabel("Global ticket search").fill("VPN");
  await page.getByLabel("Global ticket search").press("Enter");
  await expect(page).not.toHaveURL(/page=1/);
  await expect(
    page.getByRole("button", { name: "Go to previous page" }),
  ).toBeDisabled();
  await page.route("**/api/v1/assets?**", (route) => route.abort("failed"));
  await page.getByRole("link", { name: "IT assets", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Retry", exact: true }),
  ).toBeVisible();
  await page.unroute("**/api/v1/assets?**");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByRole("table")).toBeVisible();
});
test("administrator maintains departments, employee roles, SLA settings and assets", async ({
  page,
}) => {
  await page.goto("/");
  if (!process.env.ADMIN_PASSWORD) throw Error("Operator password required");
  await page
    .getByLabel("Email address")
    .fill(process.env.ADMIN_EMAIL ?? "admin@resolveops.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Operations overview" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Departments", exact: true }).click();
  await page.getByRole("button", { name: "New department" }).click();
  const name = `Review QA ${Date.now()}`;
  await page.getByLabel("Department name").fill(name);
  await choose(page, "Manager", "Alex Rivera");
  await page.getByRole("button", { name: "Save department" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("cell", { name, exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Employees", exact: true }).click();
  await page.getByRole("button", { name: "New employee" }).click();
  await page.getByLabel("Display name").fill(name);
  await page
    .getByLabel("Email address")
    .fill(`review-${Date.now()}@example.test`);
  await choose(page, "Application role", "Technician");
  await choose(page, "Department", name);
  await page.getByRole("button", { name: "Save employee" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "SLA policies", exact: true }).click();
  await page
    .getByRole("button", { name: "View record LOW", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Edit SLA policy", exact: true })
    .click();
  await page.getByLabel("IANA time zone").fill("Invalid/Zone");
  await page.getByRole("button", { name: "Save SLA policy" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Invalid request value" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("link", { name: "IT assets", exact: true }).click();
  await page
    .getByRole("button", { name: /View record/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Edit asset" }).click();
  await choose(page, "Asset status", "Maintenance");
  await choose(page, "Assigned employee", "Select…");
  await page
    .getByLabel("Maintenance or assignment note")
    .fill("Review: validated maintenance workflow");
  await expect(page.getByRole("dialog")).toHaveCount(1);
  const dialogA11y = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(dialogA11y.violations).toEqual([]);
  await page.getByRole("button", { name: "Save asset" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: /View record/ })
    .first()
    .click();
  await expect(
    page.getByText(/Review: validated maintenance workflow/),
  ).toBeVisible();
});
