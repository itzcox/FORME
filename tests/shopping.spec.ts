import { test, expect } from "@playwright/test";
test("select variant, save piece, edit bag, block preview payment", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Style is in the details." }),
  ).toBeVisible();
  await page.goto("/products/the-relaxed-shirt");
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(
    page.getByText("Choose a size before adding this piece.", { exact: true }),
  ).toContainText("Choose a size");
  await page.getByRole("button", { name: "M", exact: true }).click();
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close bag" }).click();
  await page
    .locator(".product-info")
    .getByRole("button", { name: "Save to wishlist" })
    .click();
  await page.goto("/wishlist");
  await expect(
    page.getByText("The relaxed cotton shirt", { exact: true }),
  ).toBeVisible();
  await page.goto("/checkout");
  await expect(
    page.getByRole("button", { name: "Continue to secure payment" }),
  ).toBeDisabled();
  await expect(
    page.getByText("These are illustrative collection pieces.", {
      exact: false,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("catalog filtering and administration boundary", async ({ page }) => {
  await page.goto("/new-arrivals");
  await page
    .getByRole("combobox", { name: "Filter by Category" })
    .selectOption("Bags");
  await expect(page.getByText("1 piece", { exact: true })).toBeVisible();
  await page.goto("/admin");
  await expect(
    page.getByText("Administration is protected.", { exact: false }),
  ).toBeVisible();
  const response = await page.request.patch("/api/admin/orders/anything", {
    data: { status: "DELIVERED" },
  });
  expect(response.status()).toBe(403);
});
