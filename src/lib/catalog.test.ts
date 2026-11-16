import { describe, it, expect } from "vitest";
import { previewProducts } from "./catalog";
import { asosPreviewProducts } from "./asos-preview";

describe("ASOS reference catalog", () => {
  it("keeps renamed source items traceable and non-purchasable", () => {
    expect(asosPreviewProducts).toHaveLength(12);
    for (const item of asosPreviewProducts) {
      expect(item.preview).toBe(true);
      expect(item.name).not.toMatch(/ASOS/i);
      expect(item.source?.brand).toBe("ASOS DESIGN");
      expect(item.source?.url).toMatch(/^https:\/\/www.asos.com\//);
      expect(item.images[0]).toMatch(/^https:\/\/images.asos-media.com\//);
      expect(item.colors).toHaveLength(1);
    }
  });
  it("has unique routes and preserves other departments", () => {
    expect(new Set(previewProducts.map((p) => p.slug)).size).toBe(
      previewProducts.length,
    );
    expect(
      previewProducts.filter((p) => p.department === "Women"),
    ).toHaveLength(12);
    expect(previewProducts.some((p) => p.department === "Men")).toBe(true);
    expect(previewProducts.some((p) => p.category === "Bags")).toBe(true);
  });
});
