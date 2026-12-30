import type { AuthConfig } from "convex/server";

const clerkIssuer = process.env.CLERK_FRONTEND_API_URL;
const cloudUrl = process.env.CONVEX_CLOUD_URL;

// Hosted sales demo only (AETOS_DEMO=1): trust tokens this deployment signs
// for itself in demoAuth.signIn. Keep "aetos-flow-demo" in step with
// DEMO_TOKEN_AUDIENCE there.
const demoProvider =
  process.env.AETOS_DEMO === "1" && cloudUrl
    ? [
        {
          type: "customJwt" as const,
          applicationID: "aetos-flow-demo",
          issuer: cloudUrl,
          jwks: `${cloudUrl}/.well-known/jwks.json`,
          algorithm: "ES256" as const,
        },
      ]
    : [];

export default {
  providers: [
    ...(clerkIssuer ? [{ domain: clerkIssuer, applicationID: "convex" }] : []),
    ...demoProvider,
  ],
} satisfies AuthConfig;
