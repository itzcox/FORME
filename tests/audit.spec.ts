import { test, expect } from "@playwright/test";
import products from "../src/data/asos-products.json";
test.setTimeout(60000);
const product = products.find((p) => p.slug === "the-midnight-column-dress")!;
const pound = products.find((p) => p.currency === "GBP")!;
test("search, all filters, sorting and empty-state recovery", async ({
  page,
}) => {
  await page.goto("/women/dresses");
  await expect(
    page.getByRole("combobox", { name: "Filter by Category" }),
  ).toBeEnabled();
  await page
    .getByRole("searchbox", { name: "Search pieces" })
    .fill("midnight column");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("searchbox", { name: "Search pieces" }).fill("");
  for (const [label, value] of [
    ["Size", product.sizes[0]],
    ["Color", product.colors[0]],
    ["Material", product.material],
  ]) {
    await page
      .getByRole("combobox", { name: `Filter by ${label}` })
      .selectOption(value);
    await expect(
      page.getByRole("link", { name: product.name, exact: true }).first(),
    ).toBeVisible();
  }
  await page
    .getByRole("combobox", { name: "Maximum price" })
    .selectOption("15000");
  await expect(page.getByRole("article")).not.toHaveCount(0);
  await page
    .getByRole("searchbox", { name: "Search pieces" })
    .fill("no-such-piece-audit");
  await expect(page.getByText("No pieces match these filters.")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByRole("article")).toHaveCount(22);
  await page
    .getByRole("combobox", { name: "Sort products" })
    .selectOption("price-asc");
  const actual = await page.locator(".product-meta > span").allTextContents();
  const expected = products
    .filter((p) => p.section === "women" && p.categorySlug === "dresses")
    .map((p) => p.price)
    .sort((a, b) => a - b);
  expect(
    actual.map((x) => Math.round(Number(x.replace(/[$,]/g, "")) * 100)),
  ).toEqual(expected);
  await page.goto("/search?q=midnight%20column");
  await expect(page.getByRole("article")).toHaveCount(1);
});
test("wishlist removal, bag quantities, currency totals and blocked checkout", async ({
  page,
}, info) => {
  await page.goto(`/products/${product.slug}`);
  await page
    .locator(".product-info")
    .getByRole("button", { name: "Save to wishlist" })
    .click();
  await expect(
    page
      .locator(".product-info")
      .getByRole("button", { name: "Remove from wishlist" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.goto("/wishlist");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("button", { name: "Remove from wishlist" }).click();
  await expect(page.getByRole("article")).toHaveCount(0);
  for (const p of [product, pound]) {
    await page.goto(`/products/${p.slug}`);
    await page.getByRole("button", { name: p.colors[0], exact: true }).click();
    await page.getByRole("button", { name: p.sizes[0], exact: true }).click();
    await page.getByRole("button", { name: "Add to bag", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Close bag" }).click();
  }
  await page.goto("/cart");
  const first = page.locator(".bag-line").filter({ hasText: product.name });
  for (let n = 1; n < 10; n++)
    await first
      .getByRole("button", { name: `Increase ${product.name} quantity` })
      .click();
  await expect(
    first.getByRole("button", { name: `Increase ${product.name} quantity` }),
  ).toBeDisabled();
  await first
    .getByRole("button", { name: `Decrease ${product.name} quantity` })
    .click();
  await expect(first.locator(".quantity > span")).toHaveText("9");
  await page.reload();
  await expect(first.locator(".quantity > span")).toHaveText("9");
  await expect(page.getByText("Subtotal · GBP")).toBeVisible();
  await expect(page.getByText("Subtotal · USD")).toBeVisible();
  await page.screenshot({
    path: `shots/audit/${info.project.name}-cart-populated.png`,
    fullPage: true,
  });
  await page.goto("/checkout");
  await expect(
    page.getByRole("button", { name: "Continue to secure payment" }),
  ).toBeDisabled();
  await page.screenshot({
    path: `shots/audit/${info.project.name}-checkout-populated.png`,
    fullPage: true,
  });
  while (
    await page.getByRole("button", { name: "Remove", exact: true }).count()
  )
    await page
      .getByRole("button", { name: "Remove", exact: true })
      .first()
      .click();
  await expect(page.locator(".bag-line")).toHaveCount(0);
});
test("corrupt persisted bag cannot crash the storefront", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() =>
    localStorage.setItem(
      "forme-bag",
      JSON.stringify([null, { product: { id: "broken" }, quantity: 1 }]),
    ),
  );
  await page.goto("/cart");
  await expect(
    page.getByText("A little room for something new."),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("blocked browser storage leaves this session usable", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Storage blocked", "QuotaExceededError");
    };
  });
  await page.goto(`/products/${product.slug}`);
  await page
    .getByRole("button", { name: product.sizes[0], exact: true })
    .click();
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".bag-line")).toHaveCount(1);
  expect(errors).toEqual([]);
});
test("keyboard focus, dialog escape, mobile destinations and reduced motion", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Open shopping bag" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Tab");
    expect(
      await page
        .getByRole("dialog")
        .evaluate((dialog) => dialog.contains(document.activeElement)),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Open shopping bag" }),
  ).toBeFocused();
  if ((page.viewportSize()?.width || 1440) < 768) {
    await page.getByRole("button", { name: "Open menu" }).tap();
    await expect(
      page.getByRole("dialog").getByRole("link", { name: "Wishlist" }),
    ).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "Account" })
      .click();
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe("auto");
});
test("missing photos have a readable fallback and malformed routes return 404", async ({
  page,
}) => {
  await page.route("https://images.asos-media.com/**", (route) =>
    route.abort(),
  );
  await page.goto(`/products/${product.slug}`);
  await expect(
    page.getByRole("img", {
      name: `${product.name}, view 1 — photo unavailable`,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  for (const route of [
    "/women/dresses/unknown",
    "/cart/unknown",
    "/account/unknown",
    "/admin/unknown",
    "/admin/products/unknown",
    "/products/no-such-piece",
  ]) {
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(404);
  }
});
test("intrinsic product image dimensions cannot overflow the page", async ({
  page,
}) => {
  await page.route("https://images.asos-media.com/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><rect width="900" height="1200" fill="#e8e6e0"/></svg>',
    }),
  );
  await page.goto(`/products/${product.slug}`);
  await expect(page.locator(".gallery img")).toBeVisible();
  await expect(
    page.getByRole("group", { name: "Size", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("group", { name: "Color", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
