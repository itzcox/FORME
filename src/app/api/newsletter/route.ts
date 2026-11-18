import {HttpError,jsonBody,rateLimit} from "@/lib/requests";
import { z } from "zod";
import { database } from "@/lib/db";
import { sameOrigin } from "@/lib/security";
export async function POST(req: Request) {
  if (!(await sameOrigin()))
    return Response.json({ message: "Request not allowed" }, { status: 403 });
  if (!process.env.DATABASE_URL)
    return Response.json(
      { message: "Subscriptions are not open yet. Please check back." },
      { status: 503 },
    );
  let body:unknown;
  try{await rateLimit(req,"newsletter",5,600);body=await jsonBody(req,2048);}
  catch(error){return Response.json({message:error instanceof HttpError?error.message:"Subscriptions are unavailable."},{status:error instanceof HttpError?error.status:503});}
  const data = z
    .object({ email: z.email().max(254), consent: z.literal(true) })
    .strict().safeParse(body);
  if (!data.success)
    return Response.json(
      { message: "Enter a valid email and agree to receive emails." },
      { status: 400 },
    );
  try {
    await database().newsletterSubscription.upsert({
      where: { email: data.data.email.toLowerCase() },
      create: { email: data.data.email.toLowerCase() },
      update: { consentAt: new Date(), unsubscribedAt: null },
    });
  } catch {
    return Response.json(
      { message: "Unable to save your subscription. Please try again later." },
      { status: 503 },
    );
  }
  return Response.json({
    message:
      "Your subscription has been saved. Every email will include an unsubscribe link.",
  });
}
