import { ownedPaypalOrder } from "@/lib/paypal-me-access";
import { api, HttpError } from "@/lib/requests";
import { invoicePdf } from "@/lib/invoices";
export const runtime = "nodejs";
export const GET = api(async (_req, context: { params: Promise<{ id: string }> }) => {
  const order = await ownedPaypalOrder((await context.params).id);
  if (!order) throw new HttpError(404, "Order not found.");
  const invoice = await invoicePdf(order.id);
  return new Response(Buffer.from(invoice.bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${invoice.number}.pdf"`, "Cache-Control": "private, no-store" } });
});
