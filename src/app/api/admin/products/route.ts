import {api,jsonBody,rateLimit} from "@/lib/requests";
import { administrator, sameOrigin } from "@/lib/security";
import { database } from "@/lib/db";
import { productInput } from "@/lib/admin";
export const POST=api(async (req: Request)=> {
  const user = await administrator();
  if (!user || !(await sameOrigin()))
    return Response.json({ error: "Not authorized" }, { status: 403 });
  await rateLimit(req,"admin-products",20,60,user.userId);
  const data = productInput.safeParse(await jsonBody(req));
  if (!data.success)
    return Response.json(
      {
        error: data.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; "),
      },
      { status: 400 },
    );
  try {
    const product = await database().$transaction(async (tx) => {
      const row = await tx.product.create({ data: data.data });
      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          action: "PRODUCT_CREATED",
          entityId: row.id,
          detail: { name: row.name },
        },
      });
      return row;
    });
    return Response.json({ id: product.id }, { status: 201 });
  } catch {
    return Response.json(
      { error: "Product could not be saved. Check for a duplicate slug." },
      { status: 409 },
    );
  }
});
export const PATCH=api(async (req: Request)=> {
  const user = await administrator();
  if (!user || !(await sameOrigin()))
    return Response.json({ error: "Not authorized" }, { status: 403 });
  await rateLimit(req,"admin-products",20,60,user.userId);
  const body = await jsonBody(req) as {id?:unknown;data?:unknown} | null,
    data = productInput.partial().safeParse(body?.data);
  if (!body?.id || !data.success)
    return Response.json({ error: "Invalid product update" }, { status: 400 });
  try {
    await database().$transaction(async (tx) => {
      await tx.product.update({
        where: { id: String(body.id) },
        data: data.data,
      });
      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          action: "PRODUCT_UPDATED",
          entityId: String(body.id),
          detail: data.data,
        },
      });
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Product could not be updated" },
      { status: 409 },
    );
  }
});
