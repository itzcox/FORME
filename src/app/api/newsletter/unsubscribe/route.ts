import { database } from "@/lib/db";
export async function POST(req: Request) {
  if (!process.env.DATABASE_URL)
    return Response.json({ message: "Unavailable" }, { status: 503 });
  const form = await req.formData().catch(() => null),
    token = String(form?.get("token") || "");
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
