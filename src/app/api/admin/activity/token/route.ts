import { administrator, sameOrigin } from "@/lib/security";
import { api, HttpError, rateLimit } from "@/lib/requests";
import { hash } from "@/lib/reservations";
export const POST = api(async req => {
  const user = await administrator(); if (!user || !(await sameOrigin())) throw new HttpError(403, "Administrator access and recent MFA are required.");
  if (!process.env.ABLY_API_KEY) throw new HttpError(503, "Managed streaming is not configured; database polling is available.");
  await rateLimit(req, "activity-token", 10, 60, user.userId);
  const Ably = await import("ably");
  const client = new Ably.Rest({ key: process.env.ABLY_API_KEY });
  const token = await client.auth.createTokenRequest({ ttl: 60000, capability: JSON.stringify({ "forme:activity": ["subscribe"] }), clientId: hash(user.userId) });
  return Response.json(token, { headers: { "Cache-Control": "private, no-store" } });
});
