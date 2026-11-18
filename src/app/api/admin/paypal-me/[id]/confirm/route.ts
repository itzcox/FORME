import { api, HttpError, jsonBody } from "@/lib/requests";
import { paymentAdministrator } from "@/lib/paypal-me-access";
import { confirmPaypalPayment, reconciliationSchema } from "@/lib/paypal-me";
import { deliverInvoice } from "@/lib/invoices";
import {after} from 'next/server';
import {recordOrderActivity} from '@/lib/activity';
export const POST = api(async (req, context: { params: Promise<{ id: string }> }) => {
  const user = await paymentAdministrator(req);
  const parsed = reconciliationSchema.safeParse(await jsonBody(req));
  if (!parsed.success) throw new HttpError(400, "Provide the verified PayPal transaction, exact USD amount, original merchant link and evidence.");
  await confirmPaypalPayment((await context.params).id, parsed.data, user.userId);
  after(async()=>{try{await recordOrderActivity((await context.params).id,'PAYMENT_VERIFIED');}catch{console.error('Payment activity recording failed');}});
  const email = await deliverInvoice((await context.params).id);
  return Response.json({ paymentStatus: "PAID", email });
});
