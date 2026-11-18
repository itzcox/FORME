import { api, HttpError, jobAuthorized } from "@/lib/requests";
import { database } from "@/lib/db";
import { deliverInvoice } from "@/lib/invoices";
export const POST = api(async req => {
  if (!jobAuthorized(req)) throw new HttpError(403, "Not authorized.");
  const jobs = await database().outbox.findMany({ where: { kind: "PAID_INVOICE", status: { in: ["PENDING", "SENDING"] }, dueAt: { lte: new Date() } }, take: 20, orderBy: { dueAt: "asc" } });
  const results = [];
  for (const job of jobs) results.push({ id: job.id, status: await deliverInvoice((job.payload as { orderId: string }).orderId) });
  return Response.json({ jobs: results });
});
