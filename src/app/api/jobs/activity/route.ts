import { api, HttpError, jobAuthorized } from "@/lib/requests";
import { expireActivity } from "@/lib/activity";
export const POST = api(async req => {
  if (!jobAuthorized(req)) throw new HttpError(403, "Not authorized.");
  return Response.json(await expireActivity());
});
