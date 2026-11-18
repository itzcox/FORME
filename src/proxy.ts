import { clerkMiddleware } from "@clerk/nextjs/server";
import {isLoopbackSelfRewrite} from '@/lib/loopback-rewrite';
import {
  NextResponse,
  type NextRequest,
  type NextFetchEvent,
} from "next/server";
const handler = clerkMiddleware();
export default async function proxy(req: NextRequest, event: NextFetchEvent) {
  if (!process.env.CLERK_SECRET_KEY) return NextResponse.next();
  const response = await handler(req, event);
  const rewrite = response?.headers.get('x-middleware-rewrite');
  if (response && rewrite) {
    if (isLoopbackSelfRewrite(req.url,rewrite)) {
      // Clerk's self-rewrite can be treated as an external proxy across loopback host aliases.
      response.headers.delete('x-middleware-rewrite');
      response.headers.set('x-middleware-next','1');
    }
  }
  return response;
}
export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico)).*)",
    "/(api|trpc)(.*)",
  ],
};
