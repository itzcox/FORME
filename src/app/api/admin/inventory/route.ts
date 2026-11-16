import { administrator, sameOrigin } from "@/lib/security";
import { database } from "@/lib/db";
import { variantInput } from "@/lib/admin";
export async function POST(req: Request) {
  const user = await administrator();
  if (!user || !(await sameOrigin()))
    return Response.json({ error: "Not authorized" }, { status: 403 });
  const data = variantInput.safeParse(await req.json().catch(() => null));
  if (!data.success)
    return Response.json(
      {
        error:
          "Enter a product, unique SKU, size, color and a whole stock quantity.",
      },
      { status: 400 },
    );
  try {
    await database().$transaction(
      async (tx) => {
        const old = await tx.productVariant.findUnique({
          where: {
            productId_size_color: {
              productId: data.data.productId,
              size: data.data.size,
              color: data.data.color,
            },
          },
        });
        if (old) {
          const pending = await tx.orderItem.findFirst({
            where: { variantId: old.id, order: { paymentStatus: "PENDING" } },
          });
          if (pending)
            throw new Error(
              "This variant has reserved stock. Reconcile pending checkouts before setting an absolute stock count.",
            );
        }
        const row = await tx.productVariant.upsert({
          where: {
            productId_size_color: {
              productId: data.data.productId,
              size: data.data.size,
              color: data.data.color,
            },
          },
          create: data.data,
          update: { stock: data.data.stock, sku: data.data.sku },
        });
        await tx.auditLog.create({
          data: {
            actorId: user.userId,
            action: "STOCK_SET",
            entityId: row.id,
            detail: { previous: old?.stock ?? 0, current: row.stock },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Unable to save stock" },
      { status: 409 },
    );
  }
}
