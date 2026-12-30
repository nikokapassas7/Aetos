import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server";

const isPublicRoute = createRouteMatcher([
  "/sign-in(.*)",
  "/sign-up(.*)",
  // Test-profile list for the switcher; the route itself 404s outside dev.
  ...(process.env.NODE_ENV === "development" ? ["/api/dev/profiles"] : []),
]);

const protectWithClerk = clerkMiddleware(async (auth, request) => {
  if (!isPublicRoute(request)) await auth.protect();
});

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  // Hosted demo: no sign-in keys; the stubbed middleware only sends visitors
  // who have not picked a demo person to the picker.
  if (process.env.NEXT_PUBLIC_AETOS_DEMO_SITE === "1")
    return protectWithClerk(request, event);
  if (
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
    !process.env.CLERK_SECRET_KEY
  ) {
    // Without sign-in keys a production build fails closed: only the home
    // and sign-in pages (which explain the missing configuration) are
    // served, every other page goes to sign-in and API routes refuse.
    if (
      process.env.NODE_ENV === "production" &&
      request.nextUrl.pathname !== "/" &&
      !isPublicRoute(request)
    ) {
      if (request.nextUrl.pathname.startsWith("/api/"))
        return NextResponse.json(
          { error: "Sign-in is not configured." },
          { status: 503 },
        );
      return NextResponse.redirect(new URL("/sign-in", request.url));
    }
    return NextResponse.next();
  }

  return protectWithClerk(request, event);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
