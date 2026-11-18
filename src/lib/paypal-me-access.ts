import { cookies } from "next/headers";
import { identity, administrator, sameOrigin } from "./security";
import { database } from "./db";
import { hash } from "./reservations";
import { HttpError, rateLimit } from "./requests";
import { z } from "zod";

export async function paymentAdministrator(req: Request) {
  const user = await administrator();
  const ages = (user?.sessionClaims as { fva?: number[] } | undefined)?.fva;
  if (!user || !ages || ![ages[0], ages[1]].every(age => typeof age === "number" && Number.isFinite(age) && age >= 0 && age <= 5) || !(await sameOrigin())) throw new HttpError(403, "Recent sign-in and MFA within five minutes are required.");
  await rateLimit(req, "paypal-settings", 15, 60, user.userId);
  return user;
}
export async function checkoutOwner(req: Request) {
  const token = z.uuid().safeParse(req.headers.get("x-checkout-token"));
  if (!token.success) throw new HttpError(400, "A checkout owner token is required.");
  const user = await identity();
  return { token: token.data, userId: user?.userId, ownerHash: hash(`${user?.userId || "guest"}:${token.data}`) };
}
export async function ownedPaypalOrder(id: string) {
  const order = await database().order.findUnique({ where: { id }, include: { items: true, events: { orderBy: { createdAt: "asc" } } } });
  if (!order || order.provider !== "paypal-me") return null;
  const user = await identity();
  if (user?.userId && user.userId === order.userId) return order;
  const token = (await cookies()).get(`forme-order-${id}`)?.value;
  return token && z.uuid().safeParse(token).success && order.ownerHash === hash(`${order.userId || "guest"}:${token}`) ? order : null;
}
