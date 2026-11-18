import { database } from "@/lib/db";
import { api, HttpError, jsonBody, rateLimit } from "@/lib/requests";
import { sameOrigin } from "@/lib/security";
import { checkoutOwner } from "@/lib/paypal-me-access";
import { createPaypalOrder, createPaypalQuote, paypalLiveAllowed, paypalQuoteSchema } from "@/lib/paypal-me";
import { paypalSettingsSchema } from "@/lib/paypal-me-config";
import { cookies } from "next/headers";
import { z } from "zod";
import {after} from 'next/server';
import {recordOrderActivity} from '@/lib/activity';
export const GET = api(async () => {
  if (!process.env.DATABASE_URL) return Response.json({ enabled: false, shipping: [] }, { headers: { "Cache-Control": "no-store" } });
  const db = database(), row = await db.storeSetting.findUnique({ where: { key: "paypal-me" } });
  const settings = paypalSettingsSchema.safeParse(row?.value);
  const enabled = paypalLiveAllowed() && settings.success && settings.data.enabled;
  const shipping = enabled ? await db.shippingMethod.findMany({ where: { active: true, country: "US" }, select: { id: true, name: true, amount: true }, orderBy: { amount: "asc" } }) : [];
  return Response.json({ enabled, shipping }, { headers: { "Cache-Control": "no-store" } });
});
export const POST = api(async req => {
  if (!(await sameOrigin())) throw new HttpError(403, "Request origin is not allowed.");
  if (!process.env.DATABASE_URL || !paypalLiveAllowed()) throw new HttpError(503, "PayPal.Me checkout has not been approved for activation.");
  const owner = await checkoutOwner(req);
  await rateLimit(req, "paypal-checkout-ingress", 30, 600);
  await rateLimit(req, "paypal-checkout", 20, 600, owner.ownerHash);
  const input = await jsonBody(req);
  if (new URL(req.url).searchParams.get("action") === "quote") {
    if (owner.userId && (await database().customerProfile.findUnique({where:{userId:owner.userId}}))?.blocked) throw new HttpError(403, "This customer account cannot start a new checkout.");
    const parsed = paypalQuoteSchema.safeParse(input);
    if (!parsed.success) throw new HttpError(400, "Check your bag, shipping method and full delivery address.");
    return Response.json(await createPaypalQuote(parsed.data, owner.ownerHash), { headers: { "Cache-Control": "no-store" } });
  }
  const parsed = z.object({ quoteId: z.string().min(1).max(100) }).strict().safeParse(input);
  const key = z.uuid().safeParse(req.headers.get("idempotency-key"));
  if (!parsed.success || !key.success) throw new HttpError(400, "A valid quote and checkout request key are required.");
  const order = await createPaypalOrder({ quoteId: parsed.data.quoteId, requestKey: key.data, ownerHash: owner.ownerHash, userId: owner.userId });
  after(async()=>{try{await recordOrderActivity(order.id,'ORDER_CREATED',req);}catch{console.error('Order activity recording failed');}});
  (await cookies()).set(`forme-order-${order.id}`, owner.token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 30 * 86400, path: "/" });
  const statusUrl = `/orders/${order.id}`;
  const url = order.paymentStatus === "PAYMENT_PENDING" && order.checkoutState === "READY" ? order.checkoutUrl : statusUrl;
  return Response.json({ url, orderId: order.id, statusUrl }, { headers: { "Cache-Control": "no-store" } });
});
