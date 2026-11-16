import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
export async function identity() {
  if (!process.env.CLERK_SECRET_KEY) return null;
  const session = await auth();
  return session.userId ? session : null;
}
export async function administrator() {
  const session = await identity();
  if (!session) return null;
  return (session.sessionClaims?.metadata as { role?: string } | undefined)
    ?.role === "admin"
    ? session
    : null;
}
export async function sameOrigin() {
  const h = await headers(),
    origin = h.get("origin");
  const configured = new URL(process.env.APP_URL || "http://127.0.0.1:3000")
    .origin;
  return origin === configured;
}
