import Stripe from "stripe";
import { NextResponse } from "next/server";
import { database } from "@/lib/db";
export async function POST(req: Request) {
  if (
    !process.env.STRIPE_SECRET_KEY ||
    !process.env.STRIPE_WEBHOOK_SECRET ||
    !process.env.DATABASE_URL
  )
    return new Response("Not configured", { status: 503 });
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature") || "",
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  if (
    ![
      "checkout.session.completed",
      "checkout.session.async_payment_succeeded",
      "checkout.session.expired",
      "checkout.session.async_payment_failed",
    ].includes(event.type)
  )
    return NextResponse.json({ received: true });
  const checkout = event.data.object as Stripe.Checkout.Session;
  const id = checkout.metadata?.orderId;
  if (!id) return new Response("Missing order reference", { status: 400 });
  const db = database();
  try {
    await db.$transaction(
      async (tx) => {
        if (await tx.webhookEvent.findUnique({ where: { id: event.id } }))
          return;
        const locked = await tx.order.updateMany({
          where: { id, paymentStatus: "PENDING" },
          data: { updatedAt: new Date() },
        });
        const order = await tx.order.findUnique({
          where: { id },
          include: { items: true },
        });
        if (!order) throw new Error("Unknown order");
        if (order.sessionId && order.sessionId !== checkout.id)
          throw new Error("Checkout session does not match");
        if (locked.count === 1) {
          if (
            event.type === "checkout.session.expired" ||
            event.type === "checkout.session.async_payment_failed"
          ) {
            for (const item of order.items)
              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { stock: { increment: item.quantity } },
              });
            await tx.order.update({
              where: { id },
              data: { paymentStatus: "FAILED" },
            });
          } else if (checkout.payment_status === "paid") {
            if (
              checkout.currency !== order.currency ||
              checkout.amount_subtotal !== order.subtotal ||
              checkout.client_reference_id !== order.id
            )
              throw new Error("Payment amount does not match");
            await tx.order.update({
              where: { id },
              data: {
                paymentStatus: "PAID",
                email: checkout.customer_details?.email,
                total: checkout.amount_total,
                sessionId: checkout.id,
                events: {
                  create: { status: "PAYMENT_CONFIRMED", actorId: "stripe" },
                },
              },
            });
          }
        }
        await tx.webhookEvent.create({ data: { id: event.id } });
      },
      { isolationLevel: "Serializable" },
    );
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error(
      "Webhook processing failed",
      event.id,
      error instanceof Error ? error.message : "unknown",
    );
    return new Response("Retry required", { status: 500 });
  }
}
