import { describe, it, expect } from "vitest";
import { cartSchema, consolidate, canTransition } from "./commerce";
describe("commerce trust boundary", () => {
  it("rejects client prices and unsafe quantities", () => {
    const item = { productId: "shirt", size: "M", color: "Ink", quantity: 1 };
    expect(
      cartSchema.safeParse({ items: [{ ...item, quantity: 0 }] }).success,
    ).toBe(false);
    expect(cartSchema.safeParse({ items: [item], price: 1 }).success).toBe(
      false,
    );
    expect(
      cartSchema.safeParse({ items: [{ ...item, quantity: 1.5 }] }).success,
    ).toBe(false);
  });
  it("merges duplicate variants before inventory reservation", () => {
    const item = { productId: "shirt", size: "M", color: "Ink", quantity: 3 };
    expect(consolidate([item, item])[0].quantity).toBe(6);
    expect(() => consolidate([{ ...item, quantity: 8 }, item])).toThrow();
  });
  it("requires verified milestone order", () => {
    expect(canTransition("UNFULFILLED", "DELIVERED")).toBe(false);
    expect(canTransition("PACKED", "SHIPPED")).toBe(true);
    expect(canTransition("DELIVERED", "PROCESSING")).toBe(false);
  });
});
