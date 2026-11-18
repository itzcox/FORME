"use client";
import { useState } from "react";
export function PaypalOrderActions({ id }: { id: string }) {
  const [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  return <><button className="text-button" disabled={busy} onClick={async () => {
    setBusy(true);
    try { const response = await fetch(`/api/paypal-me/${id}/cancel`, { method: "POST" }); const result = await response.json(); if (!response.ok) throw new Error(result.error); setMessage(result.message); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save your request."); } finally { setBusy(false); }
  }}>I did not complete payment — request cancellation</button><p role="status">{message}</p></>;
}
