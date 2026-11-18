import { describe, expect, it } from "vitest";
import { paypalAmountUrl, paypalBase, paypalSettingsSchema, paypalDefaults } from "./paypal-me-config";
import { paypalQuoteSchema } from "./paypal-me";
describe("PayPal.Me request validation", () => {
  it("uses integer cents and an explicit USD amount", () => {
    for (const [cents, amount] of [[12550, "125.50"], [15000, "150.00"], [1, "0.01"], [10001, "100.01"]] as const) expect(paypalAmountUrl("https://paypal.me/FixtureOnly/", cents)).toBe(`https://paypal.me/FixtureOnly/${amount}USD`);
    for (const amount of [0, -1, 1.5, NaN, Infinity, 100_000_001]) expect(() => paypalAmountUrl("https://paypal.me/FixtureOnly", amount)).toThrow();
  });
  it("accepts only the exact HTTPS paypal.me account URL", () => {
    expect(paypalBase("https://PAYPAL.ME/FixtureOnly/")).toBe("https://paypal.me/FixtureOnly");
    for (const url of ["http://paypal.me/FixtureOnly", "https://paypal.me.evil.test/FixtureOnly", "https://evil.test/paypal.me/FixtureOnly", "https://user@paypal.me/FixtureOnly", "https://paypal.me:444/FixtureOnly", "https://paypal.me/FixtureOnly/125USD", "https://paypal.me/FixtureOnly?redirect=x", "https://paypal.me/FixtureOnly#x", "javascript:alert(1)", "https://paypal.me/", "https://paypal.me/has-dash"]) expect(() => paypalBase(url), url).toThrow();
  });
  it("rejects enabling without commercial evidence and unknown tax treatment", () => {
    expect(paypalSettingsSchema.safeParse({ ...paypalDefaults, url: "https://paypal.me/FixtureOnly", enabled: true }).success).toBe(false);
    expect(paypalSettingsSchema.safeParse({ ...paypalDefaults, url: "https://paypal.me/FixtureOnly", taxMode: "not_required" }).success).toBe(false);
  });
  it("rejects empty carts and client-supplied totals", () => {
    expect(paypalQuoteSchema.safeParse({ items: [] }).success).toBe(false);
    expect(paypalQuoteSchema.safeParse({ items: [], total: 1 }).success).toBe(false);
  });
});
