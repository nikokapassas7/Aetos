import { defineConfig } from "vitest/config";

// Runs the local preview backend (convex-test in memory) as a long-lived
// "test" so Vite can resolve the Convex modules. Development only.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tools/preview/server.preview.ts"],
    testTimeout: 24 * 60 * 60 * 1000,
    hookTimeout: 120_000,
  },
});
