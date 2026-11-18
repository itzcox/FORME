import { api, HttpError, rateLimit } from "@/lib/requests";
import { ownedPaypalOrder } from "@/lib/paypal-me-access";
import { sameOrigin } from "@/lib/security";
import { requestPaypalCancellation } from "@/lib/paypal-me";
export const POST = api(async (req, context: { params: Promise<{ id: string }> }) => {
  if (!(await sameOrigin())) throw new HttpError(403, "Request origin is not allowed.");
  const order = await ownedPaypalOrder((await context.params).id);
  if (!order) throw new HttpError(404, "Order not found.");
  await rateLimit(req, "paypal-cancellation", 5, 600, order.id);
  await requestPaypalCancellation(order.id, order.userId || "guest");
  return Response.json({ message: "Your request is saved. Payment remains pending until the store reviews PayPal; no refund or payment confirmation has been issued." });
});
