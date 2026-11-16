import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile, mkdir, writeFile } from "node:fs/promises";

const base = process.env.AUDIT_URL || "http://127.0.0.1:3000";
const output = "shots/audit";
await mkdir(output, { recursive: true });
const products = JSON.parse(
  await readFile("src/data/asos-products.json", "utf8"),
);
const taxonomy = JSON.parse(
  await readFile("src/data/catalog-taxonomy.json", "utf8"),
);
const admin = [
  "overview",
  "products",
  "categories",
  "collections",
  "inventory",
  "orders",
  "payments",
  "customers",
  "discounts",
  "analytics",
  "content",
  "support",
  "settings",
];
const roots = [
  "/",
  "/new-arrivals",
  "/women",
  "/men",
  "/shoes",
  "/bags",
  "/accessories",
  "/collections",
  "/sale",
  "/search",
  "/wishlist",
  "/cart",
  "/checkout",
  "/about",
  "/contact",
  "/shipping-returns",
  "/privacy",
  "/terms",
  "/journal",
  "/account",
  "/account/settings",
  "/account/orders",
  "/track-order",
  "/order-confirmation",
  "/unsubscribe",
  "/admin",
  ...admin.map((s) => `/admin/${s}`),
  "/admin/orders/audit-nonexistent",
];
const categories = taxonomy.flatMap((s) => s.categories.map((c) => c.href));
const major = [
  "/",
  "/women/dresses",
  "/products/the-midnight-column-dress",
  "/wishlist",
  "/cart",
  "/checkout",
  "/account",
  "/track-order",
  "/admin",
  "/admin/products",
  "/admin/orders",
  "/admin/payments",
  "/admin/inventory",
  "/admin/analytics",
];
const report = {
  base,
  startedAt: new Date().toISOString(),
  routes: [],
  productRoutes: {},
  accessibility: [],
  api: [],
  consoleErrors: [],
  screenshots: [],
  design: [],
  performance: [],
};
const browser = await chromium.launch({ channel: "msedge", headless: true });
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
    page.on("pageerror", (error) =>
      report.consoleErrors.push({
        device,
        url: page.url(),
        message: error.message,
      }),
    );
    const routes = [
      ...new Set([
        ...(device === "desktop" ? [...roots, ...categories] : roots),
        ...major,
      ]),
    ];
    for (const route of routes) {
      const response = await page.goto(base + route, { waitUntil: "load" });
      await page.locator("main h1").first().waitFor();
      await page
        .locator(".filter-fields select")
        .first()
        .waitFor({ state: "visible", timeout: 1000 })
        .catch(() => {});
      const measured = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth,
        heading: document.querySelector("main h1")?.textContent,
        background: getComputedStyle(document.body).backgroundColor,
        ink: getComputedStyle(document.body).color,
        font: getComputedStyle(document.body).fontFamily,
        headingFont: getComputedStyle(document.querySelector("main h1"))
          .fontFamily,
        columns: document.querySelector(".product-grid")
          ? getComputedStyle(document.querySelector(".product-grid"))
              .gridTemplateColumns
          : null,
        brokenLoadedImages: [...document.images]
          .filter((i) => i.complete && !i.naturalWidth)
          .map((i) => i.src),
        transparentSwatches: [...document.querySelectorAll(".swatches span")]
          .filter(
            (e) => getComputedStyle(e).backgroundColor === "rgba(0, 0, 0, 0)",
          )
          .map((e) => e.title),
        unavailablePhotos:
          document.querySelectorAll(".photo-unavailable").length,
      }));
      report.routes.push({
        device,
        route,
        status: response.status(),
        ...measured,
      });
      if (major.includes(route)) {
        await page.evaluate(async () => {
          for (const i of document.images) i.loading = "eager";
          await Promise.all(
            [...document.images].map((i) => i.decode().catch(() => {})),
          );
        });
        const path = `${output}/${device}-${route === "/" ? "home" : route.slice(1).replaceAll("/", "-")}.png`;
        await page.screenshot({ path, fullPage: true });
        report.screenshots.push({ device, route, path });
        report.design.push({ device, route, ...measured });
        const a11y = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        report.accessibility.push({
          device,
          route,
          violations: a11y.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            description: v.description,
            helpUrl: v.helpUrl,
            nodes: v.nodes.map((n) => ({
              target: n.target,
              summary: n.failureSummary,
            })),
          })),
          incomplete: a11y.incomplete.map((v) => ({
            id: v.id,
            nodes: v.nodes.length,
          })),
        });
      }
    }
    await context.close();
    await writeFile(`${output}/results.json`, JSON.stringify(report, null, 2));
    console.log(
      `${device}: ${routes.length} routes and ${major.length} screenshots completed`,
    );
  }
  const context = await browser.newContext();
  for (const [method, route, origin, expected] of [
    ["POST", "/api/checkout", base, 503],
    ["POST", "/api/checkout", "https://untrusted.example", 403],
    ["POST", "/api/admin/products", base, 403],
    ["PATCH", "/api/admin/products", base, 403],
    ["POST", "/api/admin/inventory", base, 403],
    ["PATCH", "/api/admin/orders/no-order", base, 403],
    ["POST", "/api/webhooks/stripe", base, 503],
    ["POST", "/api/newsletter", base, 503],
    ["POST", "/api/newsletter", "https://untrusted.example", 403],
    ["POST", "/api/newsletter/unsubscribe", base, 503],
    ["POST", "/api/catalog-import", base, 404],
  ]) {
    const r = await context.request.fetch(base + route, {
      method,
      headers: { origin },
      data: {},
    });
    report.api.push({
      method,
      route,
      origin,
      status: r.status(),
      expected,
      pass: r.status() === expected,
    });
  }
  // Request every product URL. Layout and interaction are exercised separately on the shared template.
  let cursor = 0,
    checked = 0;
  const failed = [];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (cursor < products.length) {
        const product = products[cursor++];
        const r = await context.request.get(`${base}/products/${product.slug}`);
        const body = await r.text();
        if (
          r.status() !== 200 ||
          !body.includes(product.name.replaceAll("&", "&amp;"))
        )
          failed.push({ slug: product.slug, status: r.status() });
        checked++;
        if (checked % 200 === 0)
          console.log(`Product pages checked: ${checked}`);
      }
    }),
  );
  report.productRoutes = { checked, failed };
  await context.close();
} finally {
  report.finishedAt = new Date().toISOString();
  await writeFile(`${output}/results.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
const failures = report.routes.filter((r) => r.status !== 200 || r.overflow);
if (
  failures.length ||
  report.productRoutes.failed?.length ||
  report.api.some((r) => !r.pass) ||
  report.consoleErrors.length ||
  report.accessibility.some((r) => r.violations.length)
)
  process.exitCode = 1;
console.log(
  JSON.stringify(
    {
      routes: report.routes.length,
      routeFailures: failures,
      productRoutes: report.productRoutes,
      accessibilityViolations: report.accessibility.reduce(
        (n, r) => n + r.violations.length,
        0,
      ),
      consoleErrors: report.consoleErrors,
      apiFailures: report.api.filter((r) => !r.pass),
    },
    null,
    2,
  ),
);
