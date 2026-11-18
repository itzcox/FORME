import { test, expect } from "@playwright/test";
import bags from "../src/data/user-bags.json";

test("supplied bags load and survive a cart reload", async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.addInitScript(()=>localStorage.setItem('forme-analytics-consent','declined'));
  await page.goto("/bags/handbags");
  for (const bag of bags) {
    await expect(page.getByText(bag.name, { exact: true })).toBeVisible();
    const img = page.locator(`img[src="${bag.images[0]}"]`).first();
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `shots/user-bags-${info.project.name}.png`, fullPage: true });
  for (const bag of bags) {
    await page.goto(`/products/${bag.slug}`);
    await expect(page.getByRole("heading", { name: bag.name, exact: true })).toBeVisible();
    await expect(page.locator(".detail-price")).toHaveText(`$${bag.price / 100}`);
    await expect.poll(() => page.locator(".gallery img").first().evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  }
  await page.getByRole("button", { name: "One size", exact: true }).click();
  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close bag" }).click();
  await page.reload();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("forme-bag") || "[]").length)).toBe(1);
  await page.goto("/checkout");
  await expect(page.getByText(bags[11].name, { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue to secure payment" })).toBeDisabled();
});
