import { after } from "next/server";
import { sameOrigin } from "@/lib/security";
import { api, HttpError, jsonBody, rateLimit } from "@/lib/requests";
import { activityInput, visitorIdentity } from "@/lib/activity-schema";
import { ingestActivity, publishActivity } from "@/lib/activity";
import { database } from "@/lib/db";
import { hash,serializable } from "@/lib/reservations";
export const POST = api(async req => {
  if (!(await sameOrigin())) throw new HttpError(403, "Request origin is not allowed.");
  if (!req.headers.get("cookie")?.split(";").some(c => c.trim() === "forme-analytics=accepted")) throw new HttpError(403, "Analytics consent is required.");
  if (!process.env.DATABASE_URL) return new Response(null, { status: 204 });
  await rateLimit(req, "activity-ingress", 240, 60);
  const parsed = activityInput.safeParse(await jsonBody(req, 8192));
  if (!parsed.success) throw new HttpError(400, "Invalid visitor activity.");
  await rateLimit(req, "activity-session", 60, 60, parsed.data.sessionId);
  const ids = await ingestActivity(parsed.data, process.env.VERCEL ? req.headers.get("x-vercel-ip-country") || undefined : undefined);
  after(async () => { try { await publishActivity(ids); } catch { console.error("Activity stream publish failed"); } });
  return Response.json({ accepted: ids.length }, { headers: { "Cache-Control": "no-store" } });
});
export const DELETE = api(async req => {
  if (!(await sameOrigin())) throw new HttpError(403, "Request origin is not allowed.");
  const parsed = visitorIdentity.strict().safeParse(await jsonBody(req, 1024));
  if (!parsed.success) throw new HttpError(400, "Invalid visitor session.");
  await rateLimit(req, "activity-revoke", 10, 60);
  await serializable(database(),async tx=>{
    const changed=await tx.visitorSession.updateMany({where:{id:parsed.data.sessionId,tokenHash:hash(parsed.data.token)},data:{revokedAt:new Date(),endedAt:new Date()}});
    if(changed.count)await tx.activityEvent.deleteMany({where:{sessionId:parsed.data.sessionId}});
  });
  return new Response(null, { status: 204 });
});
