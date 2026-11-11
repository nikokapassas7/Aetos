/** Development-only replacement for @clerk/nextjs/server (preview mode). */
import { NextResponse } from "next/server";

export async function auth() {
  return { userId: "preview", getToken: async () => "preview" };
}
export async function clerkClient() {
  return {
    invitations: {
      createInvitation: async () => ({ id: "preview-invitation" }),
    },
  };
}
export function createRouteMatcher() {
  return () => true;
}
export function clerkMiddleware() {
  return () => NextResponse.next();
}
