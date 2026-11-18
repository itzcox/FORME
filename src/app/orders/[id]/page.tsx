import { notFound } from "next/navigation";
import Link from "next/link";
import { ownedPaypalOrder } from "@/lib/paypal-me-access";
import { money } from "@/lib/format";
import { PaypalOrderActions } from "@/components/paypal-order-actions";
export const metadata = { title: "Your order", robots: { index: false, follow: false } };
export default async function OrderStatus({ params }: { params: Promise<{ id: string }> }) {
  const order = await ownedPaypalOrder((await params).id);
  if (!order) notFound();
  const paid = ["PAID", "PARTIALLY_REFUNDED", "REFUNDED"].includes(order.paymentStatus);
  return <div className="page"><div className="breadcrumbs"><Link href="/">Home</Link> / Order status</div><h1 className="page-title">Your order.</h1>
    <div className="checkout-grid"><section><p className="notice">{order.paymentStatus}</p><p>Order {order.id}</p><p>{order.customerName} · {order.email}</p>
      {!paid && <p>Your payment is awaiting verification against the store’s PayPal records. Opening PayPal or returning here does not confirm payment.</p>}
      <h2>Order summary</h2>{order.items.map(item => <article key={item.id} style={{ padding: "16px 0", borderBottom: "1px solid var(--line)" }}><p>{item.name}</p><p className="small muted">{item.size} / {item.color} · Quantity {item.quantity} · {money(item.price)} each</p><p>{money(item.price * item.quantity)}</p></article>)}
      <h2>Shipping address</h2><p>{order.customerName}</p>{Object.values(order.shippingAddress as Record<string, string>).filter(Boolean).map((value, i) => <p key={i}>{value}</p>)}
      <h2>Fulfilment</h2><p>{order.fulfilmentStatus.replaceAll("_", " ")} · {order.deliveryStatus.replaceAll("_", " ")}</p><ol className="tracking">{order.events.map(event => <li key={event.id}>{event.status.replaceAll("_", " ")} · {event.createdAt.toISOString().slice(0, 10)}</li>)}</ol>
    </section><aside className="summary-panel"><h2>Total · USD</h2><p className="between"><span>Subtotal</span><span>{money(order.subtotal)}</span></p><p className="between"><span>Shipping · {order.shippingMethod}</span><span>{money(order.shippingAmount)}</span></p><p className="between"><span>Tax</span><span>{money(order.taxAmount)}</span></p><p className="between"><strong>Total</strong><strong>{money(order.total!)}</strong></p>
      {paid ? <><p>Verified payment reference: {order.providerReference?.replace("paypal-me:", "")}</p><a className="button" href={`/orders/${order.id}/invoice`}>Download paid invoice</a></> : <><p className="small muted">This is a PAYMENT_PENDING order summary, not a paid invoice.</p>{order.checkoutState === "READY" && <a className="button" href={order.checkoutUrl!} rel="noreferrer">Continue to PayPal — Pay {money(order.total!)}</a>}<PaypalOrderActions id={order.id}/></>}
      <p className="small muted">If you have already paid, do not pay again. Contact support with your order ID and PayPal transaction reference.</p><Link className="link" href="/contact">Contact support</Link>
    </aside></div></div>;
}
