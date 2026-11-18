import { api, HttpError, jsonBody } from "@/lib/requests";
import { paymentAdministrator } from "@/lib/paypal-me-access";
import { paypalSettingsSchema } from "@/lib/paypal-me-config";
import { savePaypalSettings } from "@/lib/paypal-me";
export const PUT = api(async req => {
  const user = await paymentAdministrator(req);
  const parsed = paypalSettingsSchema.safeParse(await jsonBody(req));
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  await savePaypalSettings(parsed.data, user.userId);
  return Response.json({ saved: true });
});
