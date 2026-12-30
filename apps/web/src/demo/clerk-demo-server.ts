/**
 * Hosted sales demo replacement for @clerk/nextjs/server (AETOS_DEMO_SITE=1).
 * The demo has no server-side sessions: pages check the chosen person in the
 * browser, and the proxy only sends visitors with no person to the picker.
 */
import { NextResponse, type NextRequest } from "next/server";

export async function auth() {
  return { userId: null, getToken: async () => null };
}

export async function clerkClient(): Promise<never> {
  throw new Error("Clerk is not used in the hosted demo.");
}

export function createRouteMatcher(patterns: string[]) {
  const matchers = patterns.map((pattern) => new RegExp(`^${pattern}$`));
  return (request: NextRequest) =>
    matchers.some((matcher) => matcher.test(request.nextUrl.pathname));
}

type Protect = { protect: () => Promise<void> };

export function clerkMiddleware(
  handler: (auth: Protect, request: NextRequest) => Promise<void> | void,
) {
  return async (request: NextRequest) => {
    const signedIn = Boolean(request.cookies.get("aetos_demo_profile")?.value);
    let redirect = false;
    await handler(
      {
        protect: async () => {
          if (!signedIn) redirect = true;
        },
      },
      request,
    );
    if (!redirect) return NextResponse.next();
    if (request.nextUrl.pathname.startsWith("/api/"))
      return NextResponse.json(
        { error: "Pick a demo person first." },
        { status: 401 },
      );
    return NextResponse.redirect(new URL("/sign-in", request.url));
  };
}
