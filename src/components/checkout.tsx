"use client";
import { useState } from "react";
import Link from "next/link";
import { Bag, useStore } from "./store";
import { money, bagTotals } from "@/lib/format";
export function Checkout({ cart = false }: { cart?: boolean }) {
  const { bag } = useStore();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const preview = bag.some((x) => x.product.preview);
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
              Your contact details, shipping address and payment are collected
              securely by Stripe. An order is confirmed only after payment
              verification.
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
          {cart ? (
            <Link href="/checkout" className="button">
              Continue to checkout
            </Link>
          ) : (
            <button
              disabled={busy || !bag.length || preview}
              className="button"
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  const response = await fetch("/api/checkout", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      items: bag.map((x) => ({
                        productId: x.product.id,
                        size: x.size,
                        color: x.color,
                        quantity: x.quantity,
                      })),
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
