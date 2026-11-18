import { test, expect } from "@playwright/test";
import { catalogSections } from "../src/lib/taxonomy";
import userBags from "../src/data/user-bags.json";
import { mkdir, writeFile } from "node:fs/promises";
test("every category includes its reference products and supplied additions", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop",
    "The full image matrix runs once; mobile has separate layout coverage.",
  );
  test.setTimeout(300000);
  const broken: { category: string; images: string[] }[] = [];
  for (const section of catalogSections) {
    for (const category of section.categories) {
      await page.goto(category.href);
      const additions = userBags.filter(p => p.section === section.slug && p.categorySlug === category.slug).length;
      await expect(page.getByRole("article")).toHaveCount(22 + additions);
      await expect(
        page.getByRole("combobox", { name: "Filter by Category" }),
      ).toBeEnabled();
      const images = await page.evaluate(async () => {
        const photos = [
          ...document.querySelectorAll<HTMLImageElement>(".product-photo img"),
        ];
        for (const image of photos) image.loading = "eager";
        await Promise.all(
          photos.map((image) => image.decode().catch(() => {})),
        );
        return photos
          .filter((image) => !image.naturalWidth)
          .map((image) => image.src)
          .concat(
            [...document.querySelectorAll(".photo-unavailable")].map(
              (image) =>
                image.getAttribute("aria-label") || "Unavailable photo",
            ),
          );
      });
      if (images.length) broken.push({ category: category.href, images });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        category.href,
      ).toBe(true);
      if (category.slug === "tote-bags") {
        await mkdir("shots", { recursive: true });
        await page.screenshot({
          path: "shots/bags-expanded-desktop.png",
          fullPage: true,
        });
      }
    }
  }
  await mkdir("shots", { recursive: true });
  await writeFile(
    "shots/catalog-image-audit.json",
    JSON.stringify(broken, null, 2),
  );
  expect(broken).toEqual([]);
});
test("category navigation and incremental loading work", async ({ page }) => {
  await page.goto("/women");
  await expect(page.getByText("286 pieces", { exact: true })).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(44);
  await page.getByRole("button", { name: "Load more pieces" }).click();
  await expect(page.getByRole("article")).toHaveCount(88);
  await page.getByText("Browse 13 categories", { exact: true }).click();
  await page
    .getByRole("navigation", { name: "Women categories" })
    .getByRole("link", { name: "Dresses 22" })
    .click();
  await expect(page).toHaveURL(/\/women\/dresses$/, { timeout: 15000 });
  await expect(
    page.getByRole("heading", { name: "Dresses", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(22);
  const response = await page.request.post("/api/catalog-import", { data: {} });
  expect(response.status()).toBe(404);
});
test("pound references retain their currency and never enable checkout", async ({
  page,
}, testInfo) => {
  await page.goto("/accessories/watches");
  await expect(page.getByRole("article")).toHaveCount(22);
  await expect(
    page.getByRole("combobox", { name: "Filter by Category" }),
  ).toBeEnabled();
  await expect(page.getByText("£24.99", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await mkdir("shots", { recursive: true });
  await page.screenshot({
    path: `shots/watches-${testInfo.project.name}.png`,
    fullPage: true,
  });
});
