import type { NextConfig } from "next";

// Preview mode (development only): replaces Clerk with a synthetic sign-in
// and talks to the in-memory preview backend in tools/preview.
const preview =
  process.env.AETOS_PREVIEW === "1" && process.env.NODE_ENV !== "production";

// Hosted sales demo (production build): visitors pick a synthetic person
// instead of signing in. Clerk is replaced and never loaded; the demo backend
// signs the tokens (convex/demoAuth.ts).
const demoSite = process.env.AETOS_DEMO_SITE === "1";

const previewAliases = demoSite
  ? {
      "@clerk/nextjs/server": "./src/demo/clerk-demo-server.ts",
      "@clerk/nextjs": "./src/demo/clerk-demo.tsx",
    }
  : preview
    ? {
        "@clerk/nextjs/server": "./src/preview/clerk-server-stub.ts",
        "@clerk/nextjs": "./src/preview/clerk-stub.tsx",
      }
    : undefined;

// Conservative headers that do not restrict Clerk or Convex script and
// connection sources. Framing, sniffing and referrer leaks are blocked.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
  },
  ...(process.env.NODE_ENV === "production"
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(demoSite
    ? {
        env: {
          NEXT_PUBLIC_AETOS_DEMO_SITE: "1",
          // Marks sign-in as available to the pages that check for Clerk.
          NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_demo_site",
        },
      }
    : {}),
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  ...(previewAliases
    ? {
        turbopack: { resolveAlias: previewAliases },
        webpack: (config: { resolve: { alias: Record<string, string> } }) => {
          for (const [from, to] of Object.entries(previewAliases))
            config.resolve.alias[from] = new URL(to, import.meta.url).pathname;
          return config;
        },
      }
    : {}),
};

export default nextConfig;
