import { database } from "@/lib/db";
export async function POST(req: Request) {
  if (!process.env.DATABASE_URL)
    return Response.json({ message: "Unavailable" }, { status: 503 });
  const form = await req.formData(),
    token = String(form.get("token") || "");
  if (!/^[0-9a-f-]{36}$/i.test(token))
    return new Response("Invalid link", { status: 400 });
  await database().newsletterSubscription.updateMany({
    where: { token },
    data: { unsubscribedAt: new Date() },
  });
  return new Response("You have been unsubscribed.");
}
