import { z } from "zod";

export function paypalBase(value: string) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== "paypal.me" || url.port || url.username || url.password || url.search || url.hash || !/^\/[A-Za-z0-9]{1,20}\/?$/.test(url.pathname))
    throw new Error("Enter an HTTPS paypal.me link with only the account name.");
  return `https://paypal.me${url.pathname.replace(/\/$/, "")}`;
}
export function paypalAmountUrl(base: string, cents: number) {
  if (!Number.isSafeInteger(cents) || cents < 1 || cents > 100_000_000) throw new Error("Invalid USD total");
  return `${paypalBase(base)}/${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}USD`;
}
export const paypalSettingsSchema = z.object({
  url: z.string().trim().max(200).transform((v, ctx) => {
    try { return paypalBase(v); } catch { ctx.addIssue({ code: "custom", message: "Use https://paypal.me/ followed by your account name." }); return z.NEVER; }
  }),
  currency: z.literal("USD"),
  enabled: z.boolean(),
  commercialEligible: z.boolean(),
  eligibilityEvidence: z.string().trim().max(1000),
  taxMode: z.enum(["stripe_tax", "not_required"]),
  taxEvidence: z.string().trim().max(1000),
  noTaxStates: z.array(z.string().regex(/^[A-Z]{2}$/)).max(60),
}).strict().refine(v => !v.enabled || (v.commercialEligible && v.eligibilityEvidence.length >= 10), "Commercial eligibility evidence is required before enabling.")
  .refine(v => v.taxMode !== "not_required" || (v.taxEvidence.length >= 10 && v.noTaxStates.length > 0), "A documented tax determination and eligible states are required.");
export type PaypalSettings = z.infer<typeof paypalSettingsSchema>;
export const paypalDefaults: PaypalSettings = { url: "", currency: "USD", enabled: false, commercialEligible: false, eligibilityEvidence: "", taxMode: "stripe_tax", taxEvidence: "", noTaxStates: [] };
export const addressSchema = z.object({
  line1: z.string().trim().min(2).max(150), line2: z.string().trim().max(150).default(""),
  city: z.string().trim().min(1).max(100), state: z.string().regex(/^[A-Z]{2}$/),
  postal_code: z.string().regex(/^\d{5}(?:-\d{4})?$/), country: z.literal("US"),
}).strict();
export const customerSchema = z.object({ name: z.string().trim().min(2).max(150), email: z.email().max(254), address: addressSchema }).strict();
