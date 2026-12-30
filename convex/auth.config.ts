import type { AuthConfig } from "convex/server";

// Convex refuses to deploy when an environment variable read here is unset,
// so this file reads only CLERK_FRONTEND_API_URL (set on every deployment,
// including the hosted demo) and the built-in CONVEX_CLOUD_URL.
const clerkIssuer = process.env.CLERK_FRONTEND_API_URL;
const cloudUrl = process.env.CONVEX_CLOUD_URL;

export default {
  providers: [
    ...(clerkIssuer ? [{ domain: clerkIssuer, applicationID: "convex" }] : []),
    // Hosted sales demo: tokens this deployment signs for itself in
    // demoAuth.signIn. That mutation refuses unless AETOS_DEMO=1, so on any
    // other deployment no such token can exist. Keep "aetos-flow-demo" in
    // step with DEMO_TOKEN_AUDIENCE there.
    {
      type: "customJwt",
      applicationID: "aetos-flow-demo",
      issuer: cloudUrl!,
      jwks: `${cloudUrl}/.well-known/jwks.json`,
      algorithm: "ES256",
    },
  ],
} satisfies AuthConfig;
