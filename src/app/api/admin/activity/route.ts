import { administrator } from "@/lib/security";
import { api, HttpError, rateLimit } from "@/lib/requests";
import { activityHistory } from "@/lib/activity";
import { activityNames } from "@/lib/activity-schema";
import { z } from "zod";
export const GET = api(async req => {
  const user = await administrator(); if (!user) throw new HttpError(403, "Administrator access and recent MFA are required.");
  await rateLimit(req, "activity-read", 60, 60, user.userId);
  const input = z.object({ q: z.string().trim().max(80).optional(), name: z.enum(activityNames).optional(), cursor: z.string().max(100).optional() }).strict().safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!input.success) throw new HttpError(400, "Invalid activity filter.");
  return Response.json(await activityHistory(input.data), { headers: { "Cache-Control": "private, no-store" } });
});
