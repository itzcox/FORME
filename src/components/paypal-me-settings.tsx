"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { paypalAmountUrl, paypalSettingsSchema, type PaypalSettings } from "@/lib/paypal-me-config";

export function PaypalMeSettings({ initial, approved }: { initial: PaypalSettings; approved: boolean }) {
  const [value, setValue] = useState(initial), [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  const router = useRouter();
  return <section className="stat" style={{ marginBottom: 32 }}><h2>PayPal.Me payment settings</h2>
    <p className="small muted">Payment method: PayPal.Me · Currency: USD</p>
    {!approved && <p className="notice">Live checkout is disabled at the server. Saving a link does not activate payments.</p>}
    <form onSubmit={async event => {
      event.preventDefault(); setMessage("");
      const parsed = paypalSettingsSchema.safeParse(value);
      if (!parsed.success) { setMessage(parsed.error.issues[0].message); return; }
      setBusy(true);
      try {
        const response = await fetch("/api/admin/paypal-me", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) });
        const result = await response.json(); if (!response.ok) throw new Error(result.error);
        setMessage("Payment settings saved. Existing orders retain their original payment link."); router.refresh();
      } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save settings."); } finally { setBusy(false); }
    }} style={{ maxWidth: 640 }}>
      <label className="field">PayPal.Me URL<input type="url" className="input" value={value.url} placeholder="https://paypal.me/YourAccount" required maxLength={200} onChange={e => setValue({ ...value, url: e.target.value })}/></label>
      <label className="field">Currency<input className="input" value="USD" readOnly/></label>
      <label className="field"><span><input type="checkbox" checked={value.commercialEligible} onChange={e => setValue({ ...value, commercialEligible: e.target.checked })}/> I verified that this account and link are eligible for commercial Goods and Services payments.</span></label>
      <label className="field">Commercial eligibility evidence<textarea className="input" value={value.eligibilityEvidence} maxLength={1000} onChange={e => setValue({ ...value, eligibilityEvidence: e.target.value })}/></label>
      <p className="small muted">Record the account/country eligibility review and date. Do not use Friends and Family or enter credentials here.</p>
      <label className="field">Tax calculation<select className="input" value={value.taxMode} onChange={e => setValue({ ...value, taxMode: e.target.value as PaypalSettings["taxMode"] })}><option value="stripe_tax">Configured Stripe Tax calculation</option><option value="not_required">Documented determination: tax not required</option></select></label>
      {value.taxMode === "not_required" && <><label className="field">Approved destination states (comma-separated)<input className="input" defaultValue={initial.noTaxStates.join(", ")} onChange={e => setValue({ ...value, noTaxStates: e.target.value.toUpperCase().split(",").map(s => s.trim()).filter(Boolean) })}/></label><label className="field">Tax determination evidence<textarea className="input" value={value.taxEvidence} maxLength={1000} onChange={e => setValue({ ...value, taxEvidence: e.target.value })}/></label><p className="small muted">Use only after a qualified review confirms no tax collection is required for every listed destination.</p></>}
      <label className="field"><span><input type="checkbox" checked={value.enabled} onChange={e => setValue({ ...value, enabled: e.target.checked })}/> Enable PayPal.Me checkout after commercial eligibility verification</span></label>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}><button className="button" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button><button type="button" className="button secondary" onClick={() => {
        try { const url = paypalAmountUrl(value.url, 100); window.open(url, "_blank", "noopener,noreferrer"); setMessage("Opened a $1.00 USD request for inspection. No payment was verified; do not authorize it unless intended."); } catch { setMessage("Enter a valid https://paypal.me/ account link first."); }
      }}>Test payment link</button></div>
      <p role="status" className="small">{message}</p>
    </form>
  </section>;
}

export function PaypalReconciliation({ id, total, merchantUrl }: { id: string; total: number; merchantUrl: string }) {
  const [message, setMessage] = useState(""), [busy, setBusy] = useState(false); const router = useRouter();
  return <section className="stat" style={{ margin: "24px 0" }}><h2>Verify PayPal.Me payment</h2><p>Original merchant: {merchantUrl}</p><p className="notice">Check the actual completed Goods and Services transaction in this merchant’s PayPal account. Match the payer, order, USD amount and recipient. A customer screenshot or redirect is not proof of payment.</p>
    <form onSubmit={async event => {
      event.preventDefault(); const form = new FormData(event.currentTarget); setBusy(true); setMessage("");
      const amount = String(form.get("amount"));
      if (!/^\d+\.\d{2}$/.test(amount)) { setMessage("Enter a USD amount with two decimal places."); setBusy(false); return; }
      try {
        const [dollars, cents] = amount.split(".");
        const response = await fetch(`/api/admin/paypal-me/${id}/confirm`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference: form.get("reference"), amount: Number(dollars) * 100 + Number(cents), currency: "USD", merchantUrl, evidence: form.get("evidence"), verified: form.has("verified") }) });
        const result = await response.json(); if (!response.ok) throw new Error(result.error);
        setMessage(`Payment verified. Invoice email: ${result.email}.`); router.refresh();
      } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to verify."); } finally { setBusy(false); }
    }} style={{ maxWidth: 640 }}>
      <label className="field">PayPal transaction ID<input className="input" name="reference" required minLength={10} maxLength={32}/></label>
      <label className="field">Verified USD amount<input className="input" name="amount" inputMode="decimal" defaultValue={(total / 100).toFixed(2)} required/></label>
      <label className="field">Verification evidence<textarea className="input" name="evidence" required minLength={20} maxLength={2000}/></label>
      <label className="field"><span><input name="verified" type="checkbox" required/> I verified the completed commercial payment in the original merchant’s PayPal records.</span></label>
      <button className="button" disabled={busy}>{busy ? "Recording…" : "Record verified payment"}</button><p role="status">{message}</p>
    </form></section>;
}
