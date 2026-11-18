import { clerkClient, reverificationErrorResponse } from "@clerk/nextjs/server";
import { identity, sameOrigin } from "@/lib/security";
import { api, HttpError, rateLimit } from "@/lib/requests";

export const POST = api(async req => {
  if (!(await sameOrigin())) throw new HttpError(403, "Request origin is not allowed.");
  const session = await identity();
  if (!session) throw new HttpError(401, "Sign in to your administrator account first.");
  await rateLimit(req, "admin-verification", 15, 60, session.userId);
  const user = await (await clerkClient()).users.getUser(session.userId);
  if (user.publicMetadata.role !== "admin") throw new HttpError(403, "This signed-in account does not have the administrator role.");
  if (!user.twoFactorEnabled) throw new HttpError(403, "Enable an authenticator in Your account → Security, then return here to verify.");
  const ages = (session.sessionClaims as { fva?: number[] }).fva;
  if (!ages || ![ages[0], ages[1]].every(age => typeof age === "number" && Number.isFinite(age) && age >= 0 && age <= 5))
    return reverificationErrorResponse({ level: "multi_factor", afterMinutes: 5 });
  return Response.json({ verified: true }, { headers: { "Cache-Control": "no-store" } });
});
