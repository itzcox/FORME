import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { database } from "./db";
import { HttpError } from "./requests";

type Invoice = { number: string; paidAt: string; orderId: string; merchant: { legalName: string; address: string; country: string; supportEmail: string }; customerName: string; email: string; address: Record<string, string>; items: { name: string; size: string; color: string; price: number; quantity: number }[]; subtotal: number; shippingAmount: number; taxAmount: number; total: number; reference: string; currency: string };
const usd = (value: number) => `$${(value / 100).toFixed(2)}`;
export async function invoicePdf(orderId: string, db = database()) {
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId } });
  if (order.provider !== "paypal-me" || !["PAID", "PARTIALLY_REFUNDED", "REFUNDED"].includes(order.paymentStatus) || !order.invoiceData || !order.providerReference) throw new HttpError(409, "An invoice is available only after verified payment.");
  const data = order.invoiceData as unknown as Invoice;
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(`${data.number} | FORME.`); pdf.setAuthor(data.merchant.legalName);
  pdf.setCreationDate(new Date(data.paidAt)); pdf.setModificationDate(new Date(data.paidAt));
  const font = await pdf.embedFont(await readFile(path.join(process.cwd(), "public/fonts/NotoSans-Regular.ttf")), { subset: true });
  let page = pdf.addPage([595.28, 841.89]), y = 785;
  const ink = rgb(0.12, 0.12, 0.11), muted = rgb(0.4, 0.4, 0.38);
  function nextPage() { page = pdf.addPage([595.28, 841.89]); y = 785; }
  function line(value: string, size = 10, color = ink) {
    const words = value.replace(/[\r\n\t]/g, " ").split(/\s+/); let row = "";
    // Wrap even a long transaction/customer identifier instead of clipping it.
    for (const word of words) for (const part of word.match(/.{1,45}/gu) || [""]) {
      const next = row ? `${row} ${part}` : part;
      if (font.widthOfTextAtSize(next, size) > 490 && row) { if (y < 65) nextPage(); page.drawText(row, { x: 50, y, size, font, color }); y -= size + 7; row = part; } else row = next;
    }
    if (y < 65) nextPage();
    page.drawText(row, { x: 50, y, size, font, color }); y -= size + 7;
  }
  line("FORME.", 28); line("PAID INVOICE", 12); y -= 12;
  line(data.number, 11); line(`Issued ${data.paidAt.slice(0, 10)} | Currency USD`, 9, muted); line(`Order ${data.orderId}`, 9, muted); y -= 15;
  line(data.merchant.legalName, 12); line(data.merchant.address); line(`${data.merchant.country} | ${data.merchant.supportEmail}`); y -= 14;
  line("BILL TO / SHIP TO", 10, muted); line(data.customerName); line(data.email);
  line([data.address.line1, data.address.line2, data.address.city, data.address.state, data.address.postal_code, data.address.country].filter(Boolean).join(", ")); y -= 20;
  line("ORDER DETAILS", 11);
  for (const item of data.items) {
    line(item.name, 11); line(`${item.color} / ${item.size} | Qty ${item.quantity} | Unit ${usd(item.price)} | Line ${usd(item.price * item.quantity)}`, 9, muted); y -= 8;
  }
  y -= 10; line(`Subtotal: ${usd(data.subtotal)}`); line(`Shipping: ${usd(data.shippingAmount)}`); line(`Tax: ${usd(data.taxAmount)}`); line(`Total paid: ${usd(data.total)} USD`, 14); y -= 15;
  line(`PayPal transaction: ${data.reference}`, 10); line("Payment manually verified against the merchant's PayPal records.", 9, muted); line("Payment confirmation does not confirm dispatch or delivery.", 9, muted);
  pdf.getPages().forEach((p, index, pages) => p.drawText(`${data.number} | ${index + 1} / ${pages.length}`, { x: 50, y: 30, size: 8, font, color: muted }));
  return { bytes: await pdf.save(), number: data.number, email: data.email };
}
export async function deliverInvoice(orderId: string, db = database(), transport: typeof fetch = fetch) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return "QUEUED_CONFIGURATION_REQUIRED";
  const row = await db.outbox.findUnique({ where: { key: `invoice:${orderId}` } });
  if (!row || row.status === "SENT") return row?.status || "NOT_QUEUED";
  const now = new Date();
  const payload = row.payload as { firstAttemptAt?: string; orderId: string; createdAt: string };
  if (payload.firstAttemptAt && now.getTime() - Date.parse(payload.firstAttemptAt) >= 23 * 3600000) {
    await db.outbox.update({ where: { id: row.id }, data: { status: "NEEDS_REVIEW", lastError: "Provider idempotency window requires manual delivery review." } });
    return "NEEDS_REVIEW";
  }
  const claimed = await db.outbox.updateMany({ where: { id: row.id, dueAt: { lte: now }, attempts: { lt: 5 }, OR: [{ status: "PENDING" }, { status: "SENDING", lockedAt: { lt: new Date(now.getTime() - 300000) } }] }, data: { status: "SENDING", lockedAt: now, attempts: { increment: 1 }, payload: { ...payload, firstAttemptAt: payload.firstAttemptAt || now.toISOString() } } });
  if (claimed.count !== 1) return "QUEUED_OR_PROCESSING";
  try {
    const invoice = await invoicePdf(orderId, db);
    const response = await transport("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(20000),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": `forme-invoice-${orderId}` },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [invoice.email], subject: `FORME. invoice ${invoice.number}`, text: `Your payment has been verified. Your invoice ${invoice.number} is attached. Dispatch and delivery updates will follow verified fulfilment events.`, attachments: [{ filename: `${invoice.number}.pdf`, content: Buffer.from(invoice.bytes).toString("base64") }] }),
    });
    if (!response.ok) throw new Error(`Email provider returned ${response.status}`);
    const result = await response.json() as { id?: string };
    if (!result.id) throw new Error("Email provider did not acknowledge delivery submission");
    await db.outbox.update({ where: { id: row.id }, data: { status: "SENT", sentAt: new Date(), lockedAt: null, lastError: null } });
    await db.auditLog.create({ data: { actorId: "invoice-worker", action: "INVOICE_EMAIL_ACCEPTED", entityId: orderId, detail: { messageId: result.id } } });
    return "SENT";
  } catch {
    await db.outbox.updateMany({ where: { id: row.id, status: "SENDING" }, data: { status: row.attempts >= 4 ? "NEEDS_REVIEW" : "PENDING", lockedAt: null, dueAt: new Date(Date.now() + 300000), lastError: "Invoice delivery was not acknowledged. Review the configured email service." } });
    return "QUEUED_RETRY";
  }
}
