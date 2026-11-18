"use client";
import { useReverification, useSession, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { AccountSignOut } from "./account-sign-out";

export function AdminAccess() {
  const { isLoaded, isSignedIn } = useUser(), { session } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const verify = useReverification(() => fetch("/api/admin/verify", { method: "POST" }));
  if (!isLoaded) return <p role="status">Checking your sign-in…</p>;
  if (!isSignedIn) return <Link href="/account" className="button">Administrator sign-in</Link>;
  return <div><p>Verify your identity to continue with this signed-in account.</p><button className="button" disabled={busy} onClick={async () => {
    setBusy(true); setMessage("");
    try {
      const response = await verify();
      if (!response) { setMessage("Verification was not completed. Try again when ready."); return; }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to verify administrator access.");
      await session?.getToken({ skipCache: true }); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Verification was not completed."); }
    finally { setBusy(false); }
  }}>{busy ? "Verifying…" : "Verify administrator access"}</button><p role="status">{message}</p><p><Link href="/account" className="link">Your account & security settings</Link></p><AccountSignOut/></div>;
}
