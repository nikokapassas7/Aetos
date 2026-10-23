---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0, root@0.0.0, HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree contained uncommitted changes. -->
## 19. Build and Deployment

The root npm workspace contains `apps/web` plus the co-located Convex backend. The Node version file specifies 24. The web workspace exposes Next.js development, production build (`next build --webpack`), and production start commands. Root scripts provide web/backend development, code generation, checks, and test execution. No deployment provider, environment matrix, or production topology is configured in the inspected source.

**Evidence:** Scripts, runtime, and environment example: [`package.json`](../../package.json), [`apps/web/package.json`](../../apps/web/package.json), [`.nvmrc`](../../.nvmrc), [`apps/web/.env.example`](../../apps/web/.env.example).

### 19.1 Build Process

Use Node 24 as recorded in `.nvmrc`; install dependencies with npm at the workspace root. `npm run build:web` delegates to the web workspace production build. `npm run dev:web` starts the web development server; `npm run dev:backend` starts Convex development; `npm run codegen` runs Convex code generation. The Playwright config starts the built web app at `http://127.0.0.1:3100` for E2E. No deployment adapter or container definition was found in scope.

### 19.2 Deployment Environments

Only a local development setup is evidenced: configure `NEXT_PUBLIC_CONVEX_URL` in `apps/web/.env.local` to connect the browser client to a Convex deployment. The example file does not identify staging/production values, a hosting vendor, CI/CD workflow, or release process. Do not infer production deployment details.

**Evidence:** Local configuration and browser-server setup: [`apps/web/.env.example`](../../apps/web/.env.example), [`playwright.config.ts`](../../playwright.config.ts).
