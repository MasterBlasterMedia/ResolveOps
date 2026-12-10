// Cold browser-context measurements on the disposable localhost review stack.
import { chromium } from "../frontend/node_modules/playwright/index.mjs";
import { writeFile, mkdir } from "node:fs/promises";
import { performance } from "node:perf_hooks";
const origin = "http://localhost:18080";
const browser = await chromium.launch();
const samples = [];
async function measure(route, label, storageState) {
  for (let n = 0; n < 5; n++) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
      storageState,
    });
    await context.addInitScript(() => {
      window.__lcp = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.__lcp = entry.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    const page = await context.newPage();
    const start = performance.now();
    await page.goto(origin + route);
    await page.getByRole("heading", { name: label, exact: true }).waitFor();
    const readyMs = performance.now() - start;
    // Fixed observation window only for collecting late paints, outside readyMs.
    await page.waitForTimeout(1000);
    samples.push({
      route,
      readyMs,
      ...(await page.evaluate(() => ({
        domContentLoadedMs:
          performance.getEntriesByType("navigation")[0]
            .domContentLoadedEventEnd,
        loadMs: performance.getEntriesByType("navigation")[0].loadEventEnd,
        lcpMs: window.__lcp,
        transferBytes: performance
          .getEntriesByType("resource")
          .reduce((sum, e) => sum + e.transferSize, 0),
      }))),
    });
    if (route === "/" && !storageState && n === 0) {
      await page.screenshot({
        path: "docs/screenshots/introduction.png",
        fullPage: true,
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({
        path: "docs/screenshots/introduction-mobile.png",
        fullPage: true,
      });
    }
    await context.close();
  }
}
try {
  await measure("/", "One workspace for every service decision.");
  const login = await browser.newContext();
  const page = await login.newPage();
  await page.goto(origin);
  await page.getByRole("button", { name: "Explore Live Demo" }).click();
  await page
    .getByRole("heading", { name: "Operations overview", exact: true })
    .waitFor();
  const state = await login.storageState();
  await measure("/", "Operations overview", state);
  await measure("/tickets", "Support tickets", state);
  await login.close();
  await mkdir(".runtime", { recursive: true });
  await writeFile(
    ".runtime/browser-performance.json",
    JSON.stringify(
      {
        at: new Date().toISOString(),
        browser: browser.version(),
        viewport: "1440x900",
        network: "localhost, unthrottled",
        samples,
      },
      null,
      2,
    ),
  );
  console.log(JSON.stringify(samples, null, 2));
} finally {
  await browser.close();
}
