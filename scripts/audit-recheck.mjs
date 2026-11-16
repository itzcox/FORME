import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile, writeFile } from "node:fs/promises";
const base = process.env.AUDIT_URL || "http://127.0.0.1:3000";
const initial = JSON.parse(await readFile("shots/audit/results.json", "utf8"));
const routes = [...new Set(initial.screenshots.map((s) => s.route))];
const results = [];
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const [device, width, height] of [
    ["desktop", 1440, 900],
    ["tablet", 768, 1024],
    ["mobile", 390, 844],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    for (const route of routes) {
      const response = await page.goto(base + route, { waitUntil: "load" });
      await page.locator("main h1").first().waitFor();
      await page.evaluate(async () => {
        for (const image of document.images) image.loading = "eager";
        await Promise.all(
          [...document.images].map((i) => i.decode().catch(() => {})),
        );
      });
      await page.waitForFunction(() =>
        [...document.images].every((i) => i.complete),
      );
      const a11y = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      const measured = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth,
        unavailablePhotos:
          document.querySelectorAll(".photo-unavailable").length,
        unhandledBrokenImages: [...document.images].filter(
          (i) => i.complete && !i.naturalWidth,
        ).length,
        transparentSwatches: [
          ...document.querySelectorAll(".swatches span"),
        ].filter(
          (s) => getComputedStyle(s).backgroundColor === "rgba(0, 0, 0, 0)",
        ).length,
        paper: getComputedStyle(document.body).backgroundColor,
        ink: getComputedStyle(document.body).color,
        bodyFont: getComputedStyle(document.body).fontFamily,
        headingFont: getComputedStyle(document.querySelector("main h1"))
          .fontFamily,
        columns: document.querySelector(".product-grid")
          ? getComputedStyle(document.querySelector(".product-grid"))
              .gridTemplateColumns
          : null,
      }));
      const path = `shots/audit/${device}-${route === "/" ? "home" : route.slice(1).replaceAll("/", "-")}.png`;
      await page.screenshot({ path, fullPage: true });
      results.push({
        device,
        route,
        status: response.status(),
        ...measured,
        violations: a11y.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
        manualReview: a11y.incomplete.map((v) => ({
          id: v.id,
          nodes: v.nodes.length,
        })),
      });
    }
    await context.close();
    await writeFile(
      "shots/audit/recheck.json",
      JSON.stringify(results, null, 2),
    );
    console.log(
      `${device}: ${routes.length} final screenshots and accessibility checks`,
    );
  }
} finally {
  await browser.close();
}
console.log(
  JSON.stringify(
    {
      checked: results.length,
      failures: results.filter(
        (r) =>
          r.status !== 200 ||
          r.overflow ||
          r.violations.length ||
          r.unhandledBrokenImages ||
          r.transparentSwatches,
      ),
      photoFallbacks: results.reduce((n, r) => n + r.unavailablePhotos, 0),
    },
    null,
    2,
  ),
);
if (
  results.some(
    (r) =>
      r.status !== 200 ||
      r.overflow ||
      r.violations.length ||
      r.unhandledBrokenImages ||
      r.transparentSwatches,
  )
)
  process.exitCode = 1;
