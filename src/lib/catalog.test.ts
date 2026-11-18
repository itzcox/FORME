import { describe, it, expect } from "vitest";
import { asosPreviewProducts as previewProducts } from "./asos-preview";
import { catalogSections } from "./taxonomy";
import { money, bagTotals } from "./format";
describe("expanded reference catalog", () => {
  it('preserves the original twelve renamed product routes',()=>{
    for(const slug of ['the-midnight-column-dress','the-waterfall-mini-dress','the-olive-long-sleeve-dress','the-asymmetric-rib-dress','the-khaki-smock-dress','the-wine-batwing-dress','the-fringe-scarf-maxi-dress','the-silver-sequin-dress','the-ochre-satin-mini','the-berry-velvet-shorts','the-raglan-everyday-sweat','the-colorline-crewneck-knit'])expect(previewProducts.some(p=>p.slug===slug),slug).toBe(true);
  });
  it("has exactly 22 products in each of the 48 requested subcategories", () => {
    expect(previewProducts).toHaveLength(1056);
    const groups = catalogSections.flatMap((section) =>
      section.categories.map((category) => ({
        section: section.slug,
        category: category.slug,
      })),
    );
    expect(groups).toHaveLength(48);
    for (const group of groups)
      expect(
        previewProducts.filter(
          (p) =>
            p.section === group.section && p.categorySlug === group.category,
        ),
        `${group.section}/${group.category}`,
      ).toHaveLength(22);
  });
  it("uses unique identities, names, routes and source photographs", () => {
    for (const key of ["id", "name", "slug"] as const)
      expect(new Set(previewProducts.map((p) => p[key])).size).toBe(1056);
    expect(
      new Set(previewProducts.map((p) => p.images[0].match(/\/(\d+)-\d/)?.[1]))
        .size,
    ).toBe(1056);
  });
  it("keeps all references non-purchasable with provenance and exact price units", () => {
    for (const item of previewProducts) {
      expect(item.preview).toBe(true);
      expect(item.source?.brand).toBeTruthy();
      expect(item.source?.url).toMatch(/^https:\/\/www.asos.com\//);
      expect(item.images[0]).toMatch(/^https:\/\/images.asos-media.com\//);
      expect(Number.isSafeInteger(item.price) && item.price > 0).toBe(true);
    }
    expect(previewProducts.filter((p) => p.currency === "GBP")).toHaveLength(6);
  });
  it("contains real watches rather than similarly named hats or gloves", () => {
    const watches = previewProducts.filter((p) => p.categorySlug === "watches");
    expect(watches).toHaveLength(22);
    for (const watch of watches) {
      expect(watch.source?.originalName).toMatch(/watch/i);
      expect(watch.source?.originalName).not.toMatch(/beanie|glove/i);
    }
  });
  it("preserves price precision and never adds different currencies together", () => {
    expect(money(2499, "GBP")).toBe("\u00a324.99");
    expect(money(4500)).toBe("$45");
    expect(
      bagTotals([
        { product: { price: 4500, currency: "USD" }, quantity: 2 },
        { product: { price: 2499, currency: "GBP" }, quantity: 1 },
      ]),
    ).toEqual([
      { currency: "USD", total: 9000 },
      { currency: "GBP", total: 2499 },
    ]);
  });
});
