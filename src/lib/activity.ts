import { database } from "./db";
import { hash, serializable } from "./reservations";
import { activityInput } from "./activity-schema";
import { HttpError } from "./requests";
import type { z } from "zod";
import type { Prisma } from "../../generated/prisma/client";

export async function publishActivity(ids: string[]) {
  if (!ids.length || !process.env.ABLY_API_KEY) return;
  const Ably = await import("ably");
  const client = new Ably.Rest({ key: process.env.ABLY_API_KEY, httpRequestTimeout: 5000 });
  await client.channels.get("forme:activity").publish("activity", { ids });
}
export async function ingestActivity(input: z.infer<typeof activityInput>, country?: string, db = database()) {
  input = activityInput.parse(input);
  return serializable(db, async tx => {
    const existing = await tx.visitorSession.findUnique({ where: { id: input.sessionId } });
    if (existing && existing.tokenHash !== hash(input.token)) throw new HttpError(403, "Invalid visitor session.");
    if (existing?.revokedAt) throw new HttpError(403, "Visitor consent was withdrawn.");
    if (!existing && !input.events.some(e => e.name === "SESSION_STARTED")) throw new HttpError(400, "Start a visitor session first.");
    const ended = input.events.some(e => e.name === "SESSION_ENDED");
    await tx.visitorSession.upsert({ where: { id: input.sessionId }, create: { id: input.sessionId, tokenHash: hash(input.token), device: input.device, country: country && /^[A-Z]{2}$/.test(country) ? country : null, endedAt: ended ? new Date() : null }, update: { lastSeenAt: new Date(), endedAt: ended ? new Date() : null } });
    const inserted: string[] = [];
    for (const event of input.events) {
      const row = await tx.activityEvent.findUnique({ where: { dedupeKey: event.id } });
      if (row) continue;
      const saved = await tx.activityEvent.create({ data: { dedupeKey: event.id, sessionId: input.sessionId, name: event.name, path: event.path, identifier: event.identifier } });
      inserted.push(saved.id);
    }
    return inserted;
  });
}
export async function recordOrderActivity(orderId: string, name: "ORDER_CREATED" | "PAYMENT_VERIFIED", req?: Request, db = database()) {
  let sessionId: string | undefined;
  if (req?.headers.get("cookie")?.split(";").some(c => c.trim() === "forme-analytics=accepted")) {
    const id = req.headers.get("x-visitor-session"), token = req.headers.get("x-visitor-token");
    if (id && token) {
      const session = await db.visitorSession.findUnique({ where: { id } });
      if (session?.tokenHash === hash(token) && !session.revokedAt) sessionId = session.id;
    }
  }
  if (!sessionId && name === "PAYMENT_VERIFIED") sessionId = (await db.activityEvent.findFirst({ where: { name: "ORDER_CREATED", identifier: orderId, source: "server" }, select: { sessionId: true } }))?.sessionId || undefined;
  if (!sessionId) return;
  if((await db.visitorSession.findUnique({where:{id:sessionId}}))?.revokedAt)return;
  const saved = await db.activityEvent.upsert({ where: { dedupeKey: `${name}:${orderId}` }, create: { dedupeKey: `${name}:${orderId}`, sessionId, name, path: "/checkout", identifier: orderId, source: "server" }, update: {} });
  await publishActivity([saved.id]);
}
export async function activityHistory(query: { q?: string; name?: string; cursor?: string }, db = database()) {
  const where: Prisma.ActivityEventWhereInput = {
    createdAt: { gte: new Date(Date.now() - 7 * 86400000) },
    ...(query.name ? { name: query.name } : {}),
    ...(query.q ? { OR: [{ sessionId: { contains: query.q, mode: "insensitive" } }, { path: { contains: query.q, mode: "insensitive" } }, { identifier: { contains: query.q, mode: "insensitive" } }] } : {}),
  };
  const [events, active] = await Promise.all([
    db.activityEvent.findMany({ where, take: 100, ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}), orderBy: [{ createdAt: "desc" }, { id: "desc" }], include: { session: { select: { device: true, country: true } } } }),
    db.visitorSession.count({ where: { lastSeenAt: { gte: new Date(Date.now() - 120000) }, endedAt: null, revokedAt:null } }),
  ]);
  return { events: events.map(({ session, ...event }) => ({ ...event, device: session?.device || "unknown", country: session?.country || null })), active, transport: process.env.ABLY_API_KEY ? "ably" : "polling", nextCursor: events.length === 100 ? events.at(-1)!.id : null, serverTime: new Date().toISOString() };
}
export async function expireActivity(db = database()) {
  return serializable(db, async tx => {
    const sessions = await tx.visitorSession.findMany({ where: { endedAt: null, lastSeenAt: { lt: new Date(Date.now() - 30 * 60000) } }, take: 500 });
    for (const session of sessions) {
      await tx.visitorSession.update({ where: { id: session.id }, data: { endedAt: new Date(session.lastSeenAt.getTime() + 30 * 60000) } });
      await tx.activityEvent.upsert({ where: { dedupeKey: `timeout:${session.id}:${session.lastSeenAt.getTime()}` }, create: { dedupeKey: `timeout:${session.id}:${session.lastSeenAt.getTime()}`, sessionId: session.id, name: "SESSION_TIMED_OUT", path: "/", source: "server" }, update: {} });
    }
    // A daily sweep at six days keeps the maximum retention within seven days.
    const removed = await tx.visitorSession.deleteMany({ where: { lastSeenAt: { lt: new Date(Date.now() - 6 * 86400000) } } });
    await tx.activityEvent.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 6 * 86400000) } } });
    return { timedOut: sessions.length, removed: removed.count };
  });
}
