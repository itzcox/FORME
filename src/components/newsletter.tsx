"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
export function Newsletter() {
  const [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <section className="newsletter">
      <div>
        <h2>A fresh perspective, in your inbox.</h2>
        <p>Collection notes, new arrivals, and the details worth knowing.</p>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setStatus("");
          try {
            const data = new FormData(e.currentTarget);
            const response = await fetch("/api/newsletter", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: data.get("email"),
                consent: data.get("consent") === "on",
              }),
            });
            const result = await response.json();
            setStatus(result.message);
          } catch {
            setStatus("Unable to connect. Please try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label htmlFor="newsletter-email">Email address</label>
        <div className="email-row">
          <input
            id="newsletter-email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <button disabled={busy} aria-label="Subscribe to newsletter">
            Subscribe <ArrowUpRight size={18} />
          </button>
        </div>
        <label className="consent">
          <input name="consent" type="checkbox" required />I agree to receive
          FORME. emails. Unsubscribe at any time.
        </label>
        <p role="status" className="small">
          {busy ? "Submitting…" : status}
        </p>
      </form>
    </section>
  );
}
