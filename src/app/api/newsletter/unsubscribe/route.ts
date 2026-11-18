import {boundedBody,HttpError,rateLimit} from "@/lib/requests";
import { database } from "@/lib/db";
export async function POST(req: Request) {
  if (!process.env.DATABASE_URL)
    return Response.json({ message: "Unavailable" }, { status: 503 });
  let token="";
  try{await rateLimit(req,"unsubscribe",20,60);if(!req.headers.get("content-type")?.includes("application/x-www-form-urlencoded"))return new Response("Invalid link",{status:400});const form=new URLSearchParams(new TextDecoder().decode(await boundedBody(req,2048)));token=form.get("token")||"";}
  catch(error){return new Response(error instanceof HttpError?error.message:"Unable to save your preference.",{status:error instanceof HttpError?error.status:503});}
  if (!/^[0-9a-f-]{36}$/i.test(token))
    return new Response("Invalid link", { status: 400 });
  try {
    await database().newsletterSubscription.updateMany({
      where: { token },
      data: { unsubscribedAt: new Date() },
    });
  } catch {
    return new Response(
      "Unable to save your preference. Please try again later.",
      { status: 503 },
    );
  }
  return new Response("You have been unsubscribed.");
}
