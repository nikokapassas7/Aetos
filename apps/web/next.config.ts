import type { NextConfig } from "next";

// Preview mode (development only): replaces Clerk with a synthetic sign-in
// and talks to the in-memory preview backend in tools/preview.
const preview =
  process.env.AETOS_PREVIEW === "1" && process.env.NODE_ENV !== "production";

const previewAliases = preview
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
