"use client";
import { safeActivityPath, type browserEvents } from "./activity-schema";
type EventName = (typeof browserEvents)[number];
type Visitor = { sessionId: string; token: string; touchedAt: number };
let queue = Promise.resolve();
export function trackingAllowed() {
  return typeof window !== "undefined" && navigator.doNotTrack !== "1" && !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl && localStorage.getItem("forme-analytics-consent") === "accepted";
}
function visitor(): Visitor | null {
  try {
    if (!trackingAllowed()) return null;
    const old = JSON.parse(sessionStorage.getItem("forme-visitor") || "null") as Visitor | null;
    const value = old && Date.now() - old.touchedAt < 30 * 60000 ? old : { sessionId: crypto.randomUUID(), token: crypto.randomUUID(), touchedAt: Date.now() };
    value.touchedAt = Date.now(); sessionStorage.setItem("forme-visitor", JSON.stringify(value)); return value;
  } catch { return null; }
}
export function activityHeaders(): Record<string, string> {
  const current = visitor(); return current ? { "x-visitor-session": current.sessionId, "x-visitor-token": current.token } : {};
}
export function trackActivity(name?: EventName, identifier?: string, beacon = false) {
  const path = typeof window !== "undefined" ? safeActivityPath(location.pathname) : null;
  if (!path) return;
  const current = visitor(); if (!current) return;
  const payload = { sessionId: current.sessionId, token: current.token, device: innerWidth < 600 ? "mobile" : innerWidth < 1024 ? "tablet" : "desktop", events: [
    { id: current.sessionId, name: "SESSION_STARTED", path },
    ...(name && name !== "SESSION_STARTED" ? [{ id: crypto.randomUUID(), name, path, ...(identifier && /^[a-zA-Z0-9_-]{1,100}$/.test(identifier) ? { identifier } : {}) }] : []),
  ] };
  const body = JSON.stringify(payload);
  if (beacon && navigator.sendBeacon) { navigator.sendBeacon("/api/activity", new Blob([body], { type: "application/json" })); return; }
  queue = queue.then(async () => {
    for(let attempt=0;attempt<2;attempt++) {
      if(!trackingAllowed())return;
      try {const response=await fetch("/api/activity",{method:"POST",headers:{"Content-Type":"application/json"},body,keepalive:true,signal:AbortSignal.timeout(10000)});if(response.ok||response.status<500)return;}
      catch{/* Retry with the same event IDs; ingestion is idempotent. */}
      if(attempt===0)await new Promise(resolve=>setTimeout(resolve,500));
    }
  });
}
export async function revokeTracking() {
  const current = sessionStorage.getItem("forme-visitor");
  if (current) { try { const { sessionId, token } = JSON.parse(current); await fetch("/api/activity", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, token }) }); } catch { /* Retention still limits any records that could not be erased. */ } }
  sessionStorage.removeItem("forme-visitor");
}
