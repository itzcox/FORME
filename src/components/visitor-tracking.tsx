"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { revokeTracking, trackActivity } from "@/lib/visitor-client";
import { safeActivityPath } from "@/lib/activity-schema";
export function VisitorTracking() {
  const path = usePathname(), [choice, setChoice] = useState<string | null>(null), [manage, setManage] = useState(false), [ready, setReady] = useState(false);
  useEffect(() => { try { setChoice(localStorage.getItem("forme-analytics-consent")); } catch { setChoice("declined"); } setReady(true); }, []);
  useEffect(() => {
    if (choice !== "accepted" || !safeActivityPath(path)) return;
    trackActivity("PAGE_OPENED");
    if (path.startsWith("/products/")) trackActivity("PRODUCT_VIEWED", path.split("/")[2]);
    if (path === "/checkout") trackActivity("CHECKOUT_STARTED");
  }, [path, choice]);
  useEffect(() => {
    if (choice !== "accepted") return;
    const interval = setInterval(() => { if (document.visibilityState === "visible") trackActivity(); }, 60000);
    const ended = () => trackActivity("SESSION_ENDED", undefined, true);
    const navigation = (event: MouseEvent) => {
      const link = (event.target as Element)?.closest("a[href]") as HTMLAnchorElement | null; if (!link) return;
      const url = new URL(link.href, location.origin);
      if (url.origin === location.origin && safeActivityPath(url.pathname)) trackActivity("NAVIGATION_CLICKED", url.pathname.replaceAll("/", "_").slice(0, 100));
      else if (url.hostname === "paypal.me") trackActivity("PAYPAL_LINK_OPENED", undefined, true);
    };
    window.addEventListener("pagehide", ended); document.addEventListener("click", navigation);
    return () => { clearInterval(interval); window.removeEventListener("pagehide", ended); document.removeEventListener("click", navigation); };
  }, [choice]);
  const privatePage = !safeActivityPath(path);
  if (!ready || privatePage) return null;
  async function choose(value: string) {
    setChoice(value); setManage(false);
    try { localStorage.setItem("forme-analytics-consent", value); document.cookie = `forme-analytics=${value}; Path=/; Max-Age=15552000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; } catch {}
    if (value !== "accepted") await revokeTracking();
  }
  return <>{(!choice || manage) ? <aside className="consent-panel" aria-label="Optional analytics"><p>May we measure browsing activity to improve FORME.? This is optional. We record page and shopping events, never form contents. Records are kept for seven days. Browser privacy signals are respected.</p><div><button className="button secondary" onClick={() => choose("declined")}>Decline analytics</button><button className="button" onClick={() => choose("accepted")}>Allow analytics</button><Link className="link" href="/privacy">Privacy details</Link></div></aside> : <button className="privacy-control link" onClick={() => setManage(true)}>Privacy choices</button>}</>;
}
