import { describe, expect, it } from "vitest";
import { readBag } from "./browser-storage";
import { previewProducts } from "./catalog";
import { sectionFor } from "./taxonomy";
import { requiresEvidence } from "./commerce";
describe("audit regressions", () => {
  it("rejects corrupt bag snapshots without dropping valid lines", () => {
    const product = previewProducts[0];
    const line = {
      product,
      size: product.sizes[0],
      color: product.colors[0],
      quantity: 1,
    };
    expect(
      readBag([
        null,
        {},
        { product: { id: "broken" }, quantity: 1 },
        { ...line, quantity: 11 },
        { ...line, product: { ...product, price: NaN } },
        line,
      ]),
    ).toEqual([line]);
    expect(readBag({})).toEqual([]);
    expect(readBag([{ ...line, size: "invalid" }])).toEqual([]);
  });
  it("routes database footwear and bags to their own sections", () => {
    expect(sectionFor({ department: "Women", category: "Sneakers" })).toBe(
      "shoes",
    );
    expect(
      sectionFor({ department: "Accessories", category: "Tote Bags" }),
    ).toBe("bags");
    expect(sectionFor({ department: "Men", category: "Shirts" })).toBe("men");
  });
  it("requires evidence for shipment and every delivery update", () => {
    for (const status of ["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"])
      expect(requiresEvidence(status)).toBe(true);
    expect(requiresEvidence("PACKED")).toBe(false);
  });
});
