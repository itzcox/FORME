"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useStore, Bag } from "./store";
import { money } from "@/lib/format";
import {activityHeaders, trackActivity} from '@/lib/visitor-client';
type Shipping = { id: string; name: string; amount: number };
type Quote = { quoteId: string; total: number; subtotal: number; shippingAmount: number; taxAmount: number; expiresAt: string; items: { name: string; price: number; quantity: number }[] };
export function PaypalCheckout({ shipping }: { shipping: Shipping[] }) {
  const { bag } = useStore();
  const [quote, setQuote] = useState<Quote | null>(null), [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [pending, setPending] = useState("");
  const [quotedBag, setQuotedBag] = useState("");
  const selection = JSON.stringify(bag.map(x => ({ productId: x.product.id, size: x.size, color: x.color, quantity: x.quantity })));
  const currentQuote = quotedBag === selection ? quote : null;
  useEffect(() => { setPending(sessionStorage.getItem("forme-pending-order") || ""); }, []);
  async function request(body: unknown, action = "") {
    let token = sessionStorage.getItem("forme-checkout-owner");
    if (!token) { token = crypto.randomUUID(); sessionStorage.setItem("forme-checkout-owner", token); }
    let key = sessionStorage.getItem("forme-paypal-request");
    if (!key) { key = crypto.randomUUID(); sessionStorage.setItem("forme-paypal-request", key); }
    const response = await fetch(`/api/paypal-me${action}`, { method: "POST", headers: { "Content-Type": "application/json", "x-checkout-token": token, "idempotency-key": key, ...activityHeaders() }, body: JSON.stringify(body) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error || "Checkout is unavailable."); return result;
  }
  return <div className="page"><div className="breadcrumbs"><Link href="/">Home</Link> / <Link href="/cart">Shopping bag</Link> / Checkout</div><h1 className="page-title">A few steps from yours.</h1>
    {pending && /^\/orders\/[a-z0-9]+$/.test(pending) && <p className="notice">Already opened a payment request? <Link className="link" href={pending}>Review your pending order before paying again.</Link></p>}
    <div className="checkout-grid"><section><Bag/><h2>Contact & delivery</h2>
      <form id="paypal-delivery" onChange={() => { setQuote(null); setMessage(""); }} onSubmit={async event => {
        event.preventDefault(); setBusy(true); setMessage(""); const form = new FormData(event.currentTarget);
        try {
          const result = await request({ items: JSON.parse(selection), shippingMethodId: form.get("shippingMethodId"), customer: { name: form.get("name"), email: form.get("email"), address: { line1: form.get("line1"), line2: form.get("line2"), city: form.get("city"), state: String(form.get("state")).toUpperCase(), postal_code: form.get("postal_code"), country: "US" } } }, "?action=quote");
          setQuote(result); setQuotedBag(selection); sessionStorage.setItem("forme-paypal-request", crypto.randomUUID());
        } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to calculate total."); } finally { setBusy(false); }
      }}>
        <label className="field">Full name<input className="input" name="name" autoComplete="name" required minLength={2} maxLength={150}/></label>
        <label className="field">Email<input className="input" type="email" name="email" autoComplete="email" required maxLength={254}/></label>
        <label className="field">Address<input className="input" name="line1" autoComplete="address-line1" required minLength={2} maxLength={150}/></label>
        <label className="field">Apartment, suite (optional)<input className="input" name="line2" autoComplete="address-line2" maxLength={150}/></label>
        <label className="field">City<input className="input" name="city" autoComplete="address-level2" required maxLength={100}/></label>
        <label className="field">State (two letters)<input className="input" name="state" autoComplete="address-level1" required pattern="[A-Za-z]{2}" maxLength={2}/></label>
        <label className="field">ZIP code<input className="input" name="postal_code" autoComplete="postal-code" required pattern="[0-9]{5}(-[0-9]{4})?" maxLength={10}/></label>
        <label className="field">Country<input className="input" value="United States" readOnly/></label>
        <label className="field">Shipping method<select className="input" name="shippingMethodId" required defaultValue=""><option value="" disabled>Select shipping</option>{shipping.map(s => <option key={s.id} value={s.id}>{s.name} — {money(s.amount)}</option>)}</select></label>
      </form>
      <p className="small muted">You will review and authorize payment on PayPal. Available funding methods and account requirements depend on PayPal’s eligibility rules. Use Goods and Services for this purchase.</p>
    </section><aside className="summary-panel"><h2>Order summary · USD</h2>
      {currentQuote ? <>{currentQuote.items.map((line, i) => <p key={i}>{line.name} · {line.quantity} × {money(line.price)} = {money(line.quantity * line.price)}</p>)}<p className="between"><span>Subtotal</span><span>{money(currentQuote.subtotal)}</span></p><p className="between"><span>Shipping</span><span>{money(currentQuote.shippingAmount)}</span></p><p className="between"><span>Tax</span><span>{money(currentQuote.taxAmount)}</span></p><p className="between"><strong>Total</strong><strong>{money(currentQuote.total)}</strong></p><button className="button" disabled={busy} onClick={async () => {
        setBusy(true); setMessage("");
        try { const result = await request({ quoteId: currentQuote.quoteId }); sessionStorage.setItem("forme-pending-order", result.statusUrl); if(result.url.startsWith('https://paypal.me/'))trackActivity('PAYPAL_LINK_OPENED',undefined,true); window.location.assign(result.url); }
        catch (error) { setMessage(error instanceof Error ? error.message : "Unable to prepare PayPal."); } finally { setBusy(false); }
      }}>{busy ? "Preparing PayPal…" : `Continue to PayPal — Pay ${money(currentQuote.total)}`}</button><p className="small muted">Your order stays PAYMENT_PENDING until the store verifies the actual PayPal transaction. If you already paid, do not submit another payment.</p></> : <><p className="muted">Enter your delivery details to calculate shipping, applicable tax and the exact total.</p><button className="button" type="submit" form="paypal-delivery" disabled={busy || !bag.length}>{busy ? "Calculating…" : "Review total"}</button></>}
      {message && <p className="error" role="alert">{message}</p>}
    </aside></div></div>;
}
