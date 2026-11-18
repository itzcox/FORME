import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import bags from "../data/user-bags.json";
import { previewProducts } from "./catalog";
import { readBag } from "./browser-storage";

describe("supplied bag collection", () => {
  it("includes all twelve supplied photos with the requested USD prices", () => {
    expect(bags).toHaveLength(12);
    expect(new Set(previewProducts.map(p => p.slug)).size).toBe(previewProducts.length);
    for (const bag of bags) {
      expect(previewProducts).toContainEqual(bag);
      expect(bag.price).toBeGreaterThanOrEqual(15000);
      expect(bag.price).toBeLessThanOrEqual(20000);
      expect(bag.currency).toBe("USD");
      expect(bag.preview).toBe(true);
      expect(existsSync(`public${bag.images[0]}`)).toBe(true);
    }
  });
  it("restores local photos in the shopping bag and rejects other local paths", () => {
    const line = { product: bags[0], size: "One size", color: bags[0].colors[0], quantity: 1 };
    expect(readBag(JSON.parse(JSON.stringify([line])))).toEqual([line]);
    for (const image of ["//untrusted.test/bag.jpg", "/media/user-bags/../secret.jpg", "javascript:alert(1)"]) {
      expect(readBag([{ ...line, product: { ...line.product, images: [image] } }])).toEqual([]);
    }
  });
});
