"use client";

import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import type { ReactNode } from "react";
import { PreviewConvexClient } from "@/preview/preview-client";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const previewUrl =
  process.env.NODE_ENV !== "production"
    ? process.env.NEXT_PUBLIC_AETOS_PREVIEW_URL
    : undefined;
const convex = previewUrl
  ? (new PreviewConvexClient(previewUrl) as unknown as ConvexReactClient)
  : convexUrl
    ? new ConvexReactClient(convexUrl)
    : null;

function AuthenticatedBackend({ children }: { children: ReactNode }) {
  if (!convex) return children;
  return (
    <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  if (!clerkKey) {
    return convex ? (
      <ConvexProvider client={convex}>{children}</ConvexProvider>
    ) : (
      children
    );
  }
  return (
    <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up">
      <AuthenticatedBackend>{children}</AuthenticatedBackend>
    </ClerkProvider>
  );
}
