import { z } from "zod";
import Stripe from "stripe";
import { database } from "./db";
import { cartSchema, consolidate } from "./commerce";
import { hash, serializable } from "./reservations";
import { HttpError } from "./requests";
import { customerSchema, paypalSettingsSchema, paypalAmountUrl } from "./paypal-me-config";
import {controlledProductImage} from './production';

type Db = ReturnType<typeof database>;
export const paypalQuoteSchema = cartSchema.extend({ shippingMethodId: z.string().min(1).max(100), customer: customerSchema }).strict();
type QuoteInput = z.infer<typeof paypalQuoteSchema>;
type Line = { productId: string; variantId: string; sku: string; name: string; size: string; color: string; price: number; quantity: number; taxCode: string | null };
type Quote = { customer: QuoteInput["customer"]; items: Line[]; subtotal: number; shippingAmount: number; shippingMethod: string; shippingMethodId: string; taxAmount: number; total: number; merchantUrl: string; business: { legalName: string; address: string; country: string; supportEmail: string }; taxReference: string; taxExpiresAt: number; settingsHash: string };
export function paypalLiveAllowed() {
  return process.env.COMMERCE_ENABLED === "true" && process.env.PAYPAL_ME_LIVE_APPROVED === "true";
}
export async function savePaypalSettings(input: unknown, actorId: string, db = database()) {
  const settings = paypalSettingsSchema.parse(input);
  return serializable(db, async tx => {
    const before = await tx.storeSetting.findUnique({ where: { key: "paypal-me" } });
    await tx.storeSetting.upsert({ where: { key: "paypal-me" }, create: { key: "paypal-me", value: settings }, update: { value: settings } });
    await tx.auditLog.create({ data: { actorId, action: "PAYPAL_ME_SETTINGS_CHANGED", entityId: "paypal-me", detail: { before: before?.value ?? null, after: settings } } });
    return settings;
  });
}
async function merchantSettings(db: Db) {
  const [row, businessRow] = await Promise.all([db.storeSetting.findUnique({ where: { key: "paypal-me" } }), db.storeSetting.findUnique({ where: { key: "business" } })]);
  const parsed = paypalSettingsSchema.safeParse(row?.value);
  const business = businessRow?.value as (Quote["business"] & { verified?: boolean }) | undefined;
  if (!parsed.success || !parsed.data.enabled || !parsed.data.commercialEligible || !business?.verified || !business.legalName || !business.address || !business.country || !business.supportEmail)
    throw new HttpError(503, "PayPal checkout requires verified commercial payment and business settings.");
  return { settings: parsed.data, business: { legalName: business.legalName, address: business.address, country: business.country, supportEmail: business.supportEmail } };
}
export async function createPaypalQuote(input: QuoteInput, ownerHash: string, db = database()) {
  input = paypalQuoteSchema.parse(input);
  const { settings, business } = await merchantSettings(db);
  const shipping = await db.shippingMethod.findFirst({ where: { id: input.shippingMethodId, active: true, country: input.customer.address.country } });
  if (!shipping) throw new HttpError(400, "Choose an available shipping method.");
  const items: Line[] = [];
  for (const line of consolidate(input.items)) {
    const variant = await db.productVariant.findUnique({ where: { productId_size_color: { productId: line.productId, size: line.size, color: line.color } }, include: { product: true } });
    if (!variant?.product.published || !variant.product.mediaVerified || variant.product.price < 10000 || (variant.product.currency||'USD')!=='USD' || variant.stock < line.quantity) throw new HttpError(409, "A selected piece or quantity is unavailable.");
    if(process.env.NODE_ENV==='production'&&(!variant.product.images.length||!variant.product.images.every(controlledProductImage)))throw new HttpError(409,'Product media is not approved for sale.');
    items.push({ productId: variant.productId, variantId: variant.id, sku: variant.sku, name: variant.product.name, size: variant.size, color: variant.color, price: variant.product.price, quantity: line.quantity, taxCode: variant.product.taxCode });
  }
  const subtotal = items.reduce((sum, line) => sum + line.price * line.quantity, 0);
  let taxAmount = 0, taxReference = "", taxExpiresAt = Date.now() + 600_000;
  if (settings.taxMode === "not_required") {
    if (!settings.noTaxStates.includes(input.customer.address.state)) throw new HttpError(400, "The store has no approved tax treatment for this destination.");
    taxReference = `documented-no-tax:${settings.taxEvidence}`;
  } else {
    if (items.some(line => !line.taxCode)) throw new HttpError(503, "A selected product needs a verified tax classification.");
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key || !(key.startsWith("sk_test_") || (paypalLiveAllowed() && key.startsWith("sk_live_")))) throw new HttpError(503, "Tax calculation is not configured.");
    const tax = await new Stripe(key, { timeout: 15000, maxNetworkRetries: 1 }).tax.calculations.create({
      currency: "usd", customer_details: { address: input.customer.address, address_source: "shipping" },
      line_items: items.map(line => ({ amount: line.price * line.quantity, reference: line.variantId, tax_behavior: "exclusive", tax_code: line.taxCode! })),
      shipping_cost: { amount: shipping.amount, tax_behavior: "exclusive", tax_code: "txcd_92010001" },
    });
    // A live PayPal payment must never use a sandbox tax calculation.
    if (paypalLiveAllowed() && !tax.livemode) throw new HttpError(503, "Live checkout requires live tax calculations.");
    taxAmount = tax.tax_amount_exclusive;
    if (tax.amount_total !== subtotal + shipping.amount + taxAmount || tax.tax_amount_inclusive !== 0) throw new HttpError(503, "Tax totals could not be verified.");
    if (!tax.id || !tax.expires_at) throw new HttpError(503, "Tax calculation did not return a usable reference.");
    taxReference = tax.id; taxExpiresAt = Math.min(taxExpiresAt, tax.expires_at * 1000);
  }
  const total = subtotal + shipping.amount + taxAmount;
  paypalAmountUrl(settings.url, total);
  const payload: Quote = { customer: input.customer, items, subtotal, shippingAmount: shipping.amount, shippingMethod: shipping.name, shippingMethodId: shipping.id, taxAmount, total, merchantUrl: settings.url, business, taxReference, taxExpiresAt, settingsHash: hash(JSON.stringify(settings)) };
  const quote = await db.checkoutQuote.create({ data: { ownerHash, payload: JSON.parse(JSON.stringify(payload)), expiresAt: new Date(taxExpiresAt) } });
  return { quoteId: quote.id, items, subtotal, shippingAmount: shipping.amount, taxAmount, total, currency: "USD", expiresAt: quote.expiresAt.toISOString() };
}
export async function createPaypalOrder(input: { quoteId: string; requestKey: string; ownerHash: string; userId?: string }, db = database()) {
  return serializable(db, async tx => {
    await tx.$queryRaw`SELECT "id" FROM "CheckoutQuote" WHERE "id"=${input.quoteId} FOR UPDATE`;
    const row = await tx.checkoutQuote.findUnique({ where: { id: input.quoteId } });
    if (!row || row.ownerHash !== input.ownerHash) throw new HttpError(404, "Checkout quote not found.");
    const previous = await tx.order.findUnique({ where: { requestKey: input.requestKey } });
    if (previous && (previous.ownerHash !== input.ownerHash || previous.requestHash !== hash(input.quoteId))) throw new HttpError(409, "This request key belongs to another checkout.");
    if (row.orderId) return tx.order.findUniqueOrThrow({ where: { id: row.orderId } });
    if (previous) return previous;
    if (input.userId && (await tx.customerProfile.findUnique({where:{userId:input.userId}}))?.blocked) throw new HttpError(403, "This customer account cannot start a new checkout.");
    const quote = row.payload as unknown as Quote;
    if (row.expiresAt.getTime() <= Date.now()) throw new HttpError(409, "Your quote expired. Review an updated total.");
    const current = await tx.storeSetting.findUnique({ where: { key: "paypal-me" } });
    const currentSettings = paypalSettingsSchema.safeParse(current?.value);
    if (!currentSettings.success || hash(JSON.stringify(currentSettings.data)) !== quote.settingsHash) throw new HttpError(409, "Payment settings changed. Review an updated total.");
    const shipping = await tx.shippingMethod.findUnique({ where: { id: quote.shippingMethodId } });
    if (!shipping?.active || shipping.amount !== quote.shippingAmount) throw new HttpError(409, "Shipping changed. Review an updated total.");
    for (const line of quote.items) {
      const variant = await tx.productVariant.findUnique({ where: { id: line.variantId }, include: { product: true } });
      if (!variant?.product.published || !variant.product.mediaVerified || (variant.product.currency||'USD')!=='USD' || variant.product.price !== line.price || variant.product.taxCode !== line.taxCode) throw new HttpError(409, "A piece changed. Review an updated total.");
      const held = await tx.productVariant.updateMany({ where: { id: line.variantId, stock: { gte: line.quantity } }, data: { stock: { decrement: line.quantity } } });
      if (held.count !== 1) throw new HttpError(409, "A selected quantity is no longer available.");
    }
    const order = await tx.order.create({ data: {
      userId: input.userId, ownerHash: input.ownerHash, requestKey: input.requestKey, requestHash: hash(input.quoteId),
      provider: "paypal-me", paymentStatus: "PAYMENT_PENDING", checkoutState: "READY", reservationStatus: "HELD",
      email: quote.customer.email, customerName: quote.customer.name, shippingAddress: quote.customer.address,
      subtotal: quote.subtotal, total: quote.total, shippingAmount: quote.shippingAmount, taxAmount: quote.taxAmount, shippingMethod: quote.shippingMethod,
      checkoutUrl: paypalAmountUrl(quote.merchantUrl, quote.total), merchantSnapshot: { url: quote.merchantUrl, business: quote.business, taxReference: quote.taxReference },
      items: { create: quote.items.map(({taxCode: _taxCode, ...line}) => line) }, reminders: { create: { kind: "PAYPAL_PAYMENT_REVIEW", dueAt: new Date(Date.now() + 86400000) } },
    } });
    await tx.checkoutQuote.update({ where: { id: row.id }, data: { orderId: order.id } });
    await tx.auditLog.create({ data: { actorId: input.userId || "guest", action: "PAYPAL_ME_ORDER_CREATED", entityId: order.id, detail: { quoteId: row.id, total: quote.total, merchant: quote.merchantUrl } } });
    return order;
  });
}
export const reconciliationSchema = z.object({ reference: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{10,32}$/), amount: z.number().int().positive(), currency: z.literal("USD"), merchantUrl: z.string().max(200), evidence: z.string().trim().min(20).max(2000), verified: z.literal(true) }).strict();
export async function requestPaypalCancellation(orderId: string, actorId: string, db = database()) {
  return serializable(db, async tx => {
    const changed = await tx.order.updateMany({ where: { id: orderId, provider: "paypal-me", paymentStatus: "PAYMENT_PENDING", checkoutState: "READY" }, data: { checkoutState: "CANCEL_REQUESTED" } });
    if (changed.count) await tx.auditLog.create({ data: { actorId, action: "PAYPAL_PAYMENT_CANCELLATION_REQUESTED", entityId: orderId, detail: { stockHeld: true, reason: "PayPal.Me links cannot be expired by this store; payment review is required." } } });
    return changed.count === 1;
  });
}
export async function confirmPaypalPayment(orderId: string, input: z.infer<typeof reconciliationSchema>, actorId: string, db = database()) {
  input = reconciliationSchema.parse(input);
  return serializable(db, async tx => {
    await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id"=${orderId} FOR UPDATE`;
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
    const snapshot = order.merchantSnapshot as { url: string; business: Quote["business"] } | null;
    if (order.provider !== "paypal-me" || input.amount !== order.total || order.currency !== "usd" || input.merchantUrl !== snapshot?.url) throw new HttpError(409, "Payment amount, currency or original merchant does not match.");
    const reference = `paypal-me:${input.reference}`;
    const existing = await tx.paymentRecord.findUnique({ where: { reference } });
    if (existing) {
      if (existing.orderId === order.id && order.paymentStatus === "PAID") return order;
      throw new HttpError(409, "This PayPal transaction has already been recorded.");
    }
    if (order.paymentStatus !== "PAYMENT_PENDING" || order.reservationStatus !== "HELD") throw new HttpError(409, "This order cannot be confirmed.");
    const invoiceNumber = `FORME-${order.id.toUpperCase()}`;
    const invoiceData = { number: invoiceNumber, paidAt: new Date().toISOString(), orderId: order.id, merchant: snapshot.business, customerName: order.customerName, email: order.email, address: order.shippingAddress, items: order.items.map(({ name, size, color, price, quantity }) => ({ name, size, color, price, quantity })), subtotal: order.subtotal, shippingAmount: order.shippingAmount, taxAmount: order.taxAmount, total: order.total, reference: input.reference, currency: "USD" };
    await tx.paymentRecord.create({ data: { orderId, provider: "paypal-me", reference, kind: "PAYMENT", status: "SUCCEEDED", amount: input.amount, currency: "usd", detail: { actorId, merchantUrl: snapshot.url, evidence: input.evidence, transactionId: input.reference } } });
    const saved = await tx.order.update({ where: { id: orderId }, data: { paymentStatus: "PAID", reservationStatus: "CONSUMED", checkoutState: "COMPLETE", providerReference: reference, invoiceNumber, invoiceUrl: `/orders/${orderId}/invoice`, invoiceData: JSON.parse(JSON.stringify(invoiceData)), events: { create: { status: "PAYMENT_CONFIRMED", actorId, reference: input.reference } } } });
    await tx.reminder.updateMany({ where: { orderId, kind: "PAYPAL_PAYMENT_REVIEW" }, data: { completedAt: new Date() } });
    await tx.reminder.createMany({ data: [2, 3, 5, 6].map(day => ({ orderId, kind: `DAY_${day}_REVIEW`, dueAt: new Date(Date.now() + day * 86400000) })), skipDuplicates: true });
    await tx.outbox.create({ data: { key: `invoice:${orderId}`, kind: "PAID_INVOICE", payload: { orderId, createdAt: new Date().toISOString() } } });
    await tx.auditLog.create({ data: { actorId, action: "PAYPAL_PAYMENT_MANUALLY_VERIFIED", entityId: orderId, detail: { reference: input.reference, amount: input.amount, merchantUrl: snapshot.url, evidence: input.evidence } } });
    return saved;
  });
}
