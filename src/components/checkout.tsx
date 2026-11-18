"use client";
import { useState, useEffect } from "react";
import { PaypalCheckout } from "./paypal-checkout";
import Link from "next/link";
import { Bag, useStore } from "./store";
import { money, bagTotals } from "@/lib/format";
export function Checkout({ cart = false }: { cart?: boolean }) {
  const { bag } = useStore();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const preview = bag.some((x) => x.product.preview);
  const [paypal, setPaypal] = useState<{enabled:boolean;shipping:{id:string;name:string;amount:number}[]}>({enabled:false,shipping:[]});
  const [stripe,setStripe]=useState<{enabled:boolean;shipping:{id:string;name:string;amount:number}[]}>({enabled:false,shipping:[]}),[shippingMethodId,setShippingMethodId]=useState('');
  useEffect(()=>{if(!cart)fetch('/api/checkout').then(r=>r.ok?r.json():null).then(value=>{if(value)setStripe(value);}).catch(()=>{});},[cart]);
  useEffect(() => { if(!cart) fetch('/api/paypal-me').then(r => r.ok?r.json():null).then(value => {if(value)setPaypal(value);}).catch(()=>{}); }, [cart]);
  if(!cart && paypal.enabled && !preview && bag.length) return <PaypalCheckout shipping={paypal.shipping}/>;
  return (
    <div className="page">
      <div className="breadcrumbs">
        <Link href="/">Home</Link> / Shopping bag {cart ? "" : "/ Checkout"}
      </div>
      <h1 className="page-title">
        {cart ? "Your shopping bag." : "A few steps from yours."}
      </h1>
      <div className="checkout-grid">
        <div>
          <Bag />
          {!cart && (
            <p className="muted">
              {stripe.enabled?'Your contact details, shipping address and payment are collected securely by Stripe. An order is confirmed only after payment verification.':'Purchases are currently unavailable. Your shopping bag stays saved in this browser.'}
            </p>
          )}
          {preview && (
            <div className="notice">
              These are illustrative collection pieces. Checkout is disabled
              until verified products and inventory are added.
            </div>
          )}
        </div>
        <aside className="summary-panel">
          <h2>Order summary</h2>
          {bagTotals(bag).map(({ currency, total }) => (
            <p className="between" key={currency}>
              <span>Subtotal · {currency}</span>
              <span>{money(total, currency)}</span>
            </p>
          ))}
          <p className="between small muted">
            <span>Shipping & tax</span>
            <span>Calculated at checkout</span>
          </p>
          {!cart&&stripe.enabled&&<label className="field">Shipping method<select className="input" value={shippingMethodId} onChange={e=>setShippingMethodId(e.target.value)} required><option value="">Choose shipping</option>{stripe.shipping.map(s=><option key={s.id} value={s.id}>{s.name} — {money(s.amount)}</option>)}</select></label>}
          {cart ? (
            <Link href="/checkout" className="button">
              Continue to checkout
            </Link>
          ) : (
            <button
              disabled={busy || !bag.length || preview || !stripe.enabled || !shippingMethodId}
              className="button"
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  const items=bag.map(x=>({productId:x.product.id,size:x.size,color:x.color,quantity:x.quantity}));
                  const signature=JSON.stringify({items,shippingMethodId});
                  let token=sessionStorage.getItem('forme-checkout-owner');if(!token){token=crypto.randomUUID();sessionStorage.setItem('forme-checkout-owner',token);}
                  let request=JSON.parse(sessionStorage.getItem('forme-stripe-request')||'null');
                  if(!request||request.signature!==signature){request={signature,key:crypto.randomUUID()};sessionStorage.setItem('forme-stripe-request',JSON.stringify(request));}
                  const response = await fetch("/api/checkout", {
                    method: "POST",
                    headers: { "Content-Type": "application/json",'idempotency-key':request.key,'x-checkout-token':token },
                    body: JSON.stringify({
                      items,shippingMethodId,
                    }),
                  });
                  const result = await response.json();
                  if (!response.ok)
                    throw new Error(result.error || "Checkout unavailable");
                  window.location.assign(result.url);
                } catch (e) {
                  setError(e instanceof Error ? e.message : "Please try again");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy
                ? "Preparing secure checkout…"
                : "Continue to secure payment"}
            </button>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <Link
            className="text-button"
            style={{ display: "block", textAlign: "center", paddingTop: 16 }}
            href="/new-arrivals"
          >
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}
