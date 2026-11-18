import { z } from "zod";
export const browserEvents = ["SESSION_STARTED", "PAGE_OPENED", "NAVIGATION_CLICKED", "PRODUCT_VIEWED", "CART_ADDED", "CART_REMOVED", "CHECKOUT_STARTED", "PAYPAL_LINK_OPENED", "SESSION_ENDED"] as const;
export const activityNames = [...browserEvents, "ORDER_CREATED", "PAYMENT_VERIFIED", "SESSION_TIMED_OUT"] as const;
export function safeActivityPath(input: string) {
  const path = input.split(/[?#]/, 1)[0];
  return /^\/(?:[a-z0-9-]+\/?){0,4}$/i.test(path) && !/^\/(admin|account|orders|api|unsubscribe|track-order|order-confirmation)(\/|$)/.test(path) ? path : null;
}
export const visitorIdentity = z.object({ sessionId: z.uuid(), token: z.uuid() });
export const activityInput = visitorIdentity.extend({
  device: z.enum(["desktop", "tablet", "mobile"]),
  events: z.array(z.object({ id: z.uuid(), name: z.enum(browserEvents), path: z.string().max(200).refine(v => safeActivityPath(v) === v, "Only public paths without query strings are accepted"), identifier: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/).optional() }).strict()).max(10),
}).strict();
