import { auth, clerkClient } from "@clerk/nextjs/server";
import { headers } from "next/headers";
export async function identity() {
  if (!process.env.CLERK_SECRET_KEY) return null;
  const session = await auth();
  return session.userId ? session : null;
}
export async function administrator() {
  const session = await identity();
  if (!session) return null;
  const factorAge=(session.sessionClaims as {fva?:number[]}).fva?.[1];
  if(typeof factorAge!=='number'||factorAge<0||factorAge>10)return null;
  // Read the authoritative role so promotions and revocations do not depend on stale token metadata.
  try {
    const user=await (await clerkClient()).users.getUser(session.userId);
    return user.publicMetadata.role==='admin'?session:null;
  } catch { return null; }
}
export async function sameOrigin() {
  const h = await headers(),
    origin = h.get("origin");
  const configured = new URL(process.env.APP_URL || "http://127.0.0.1:3000")
    .origin;
  return origin === configured;
}
