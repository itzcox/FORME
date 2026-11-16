import { NextResponse } from "next/server";
import Stripe from "stripe";
import { database } from "@/lib/db";
import { cartSchema, consolidate } from "@/lib/commerce";
import { identity, sameOrigin } from "@/lib/security";
export async function POST(req: Request) {
  if (!(await sameOrigin()))
    return NextResponse.json(
      { error: "Request origin is not allowed" },
      { status: 403 },
    );
  if (
    process.env.COMMERCE_ENABLED !== "true" ||
    !process.env.DATABASE_URL ||
    !process.env.STRIPE_SECRET_KEY
  )
    return NextResponse.json(
      { error: "Checkout is not configured yet." },
      { status: 503 },
    );
  const input = cartSchema.safeParse(await req.json().catch(() => null));
  if (!input.success)
    return NextResponse.json(
      { error: "Check the selected products and quantities." },
      { status: 400 },
    );
  const db = database();
  let orderId: string | undefined;
  try {
    const items = consolidate(input.data.items),
      session = await identity();
    // Guest checkout is supported by Stripe; local preview prices never enter this transaction.
    const order = await db.$transaction(async (tx) => {
      const lines = [];
      for (const item of items) {
        const variant = await tx.productVariant.findUnique({
          where: {
            productId_size_color: {
              productId: item.productId,
              size: item.size,
              color: item.color,
            },
          },
          include: { product: true },
        });
        if (
          !variant ||
          !variant.product.published ||
          variant.product.price <= 0
        )
          throw new Error("A selected piece is unavailable");
        const reserved = await tx.productVariant.updateMany({
          where: { id: variant.id, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (reserved.count !== 1)
          throw new Error("A selected size is out of stock");
        lines.push({
          variantId: variant.id,
          sku: variant.sku,
          name: variant.product.name,
          size: variant.size,
          color: variant.color,
          price: variant.product.price,
          quantity: item.quantity,
        });
      }
      return tx.order.create({
        data: {
          userId: session?.userId,
          subtotal: lines.reduce((sum, x) => sum + x.price * x.quantity, 0),
          items: { create: lines },
        },
        include: { items: true },
      });
    });
    orderId = order.id;
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY),
      base = process.env.APP_URL || "http://localhost:3000";
    const checkout = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        client_reference_id: order.id,
        metadata: { orderId: order.id },
        line_items: order.items.map((x) => ({
          price_data: {
            currency: "usd",
            unit_amount: x.price,
            product_data: {
              name: x.name,
              description: `${x.color} / ${x.size}`,
            },
          },
          quantity: x.quantity,
        })),
        shipping_address_collection: { allowed_countries: ["US"] },
        automatic_tax: { enabled: true },
        invoice_creation: { enabled: true },
        success_url: `${base}/order-confirmation?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${base}/cart`,
        expires_at: Math.floor(Date.now() / 1000) + 1800,
      },
      { idempotencyKey: `checkout-${order.id}` },
    );
    await db.order.update({
      where: { id: order.id },
      data: { sessionId: checkout.id },
    });
    return NextResponse.json({ url: checkout.url });
  } catch (error) {
    // If Stripe accepted a session but a later database write failed, do not release a payable reservation.
    if (orderId) {
      const pending = await db.order.findUnique({ where: { id: orderId } });
      if (pending && !pending.sessionId)
        console.error("Checkout needs reconciliation", orderId);
    }
    console.error(
      "Checkout failed",
      error instanceof Error ? error.message : "unknown",
    );
    return NextResponse.json(
      { error: "Unable to prepare checkout. Please try again later." },
      { status: 409 },
    );
  }
}
