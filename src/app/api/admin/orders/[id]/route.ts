import {api,jsonBody,rateLimit} from "@/lib/requests";
import { administrator, sameOrigin } from "@/lib/security";
import { database } from "@/lib/db";
import { canTransition, requiresEvidence } from "@/lib/commerce";
import { z } from "zod";
export const PATCH=api(async(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
)=> {
  const user = await administrator();
  if (!user || !(await sameOrigin()))
    return Response.json({ error: "Not authorized" }, { status: 403 });
  await rateLimit(req,"admin-fulfilment",20,60,user.userId);
  const input = z
    .object({
      status: z.enum([
        "PROCESSING",
        "PACKED",
        "SHIPPED",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
      ]),
      reference: z.string().trim().max(200).optional(),
    })
    .safeParse(await jsonBody(req));
  if (!input.success)
    return Response.json({ error: "Invalid update" }, { status: 400 });
  const { id } = await params;
  try {
    await database().$transaction(
      async (tx) => {
        const order = await tx.order.findUnique({
          where: { id },
          include: { events: { orderBy: { createdAt: "desc" }, take: 1 } },
        });
        if (!order || order.paymentStatus !== "PAID")
          throw new Error("Only verified paid orders can be fulfilled");
        const latest = order.events[0]?.status;
        const current =
          latest && latest !== "PAYMENT_CONFIRMED" ? latest : "UNFULFILLED";
        if (!canTransition(current, input.data.status))
          throw new Error("Invalid fulfilment transition");
        if (requiresEvidence(input.data.status) && !input.data.reference)
          throw new Error("Shipping or delivery evidence required");
        await tx.trackingEvent.create({
          data: {
            orderId: id,
            status: input.data.status,
            reference: input.data.reference,
            actorId: user.userId,
          },
        });
        await tx.order.update({
          where: { id },
          data: ["OUT_FOR_DELIVERY", "DELIVERED"].includes(input.data.status)
            ? { deliveryStatus: input.data.status }
            : {
                fulfilmentStatus: input.data.status,
                ...(input.data.status === "SHIPPED"
                  ? { deliveryStatus: "IN_TRANSIT" }
                  : {}),
              },
        });
        await tx.auditLog.create({
          data: {
            actorId: user.userId,
            action: "ORDER_MILESTONE",
            entityId: id,
            detail: input.data,
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Update failed" },
      { status: 409 },
    );
  }
});
