---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0; root@0.0.0; HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree dirty. -->

## 2. Environment and Configuration

Local development uses Node.js 24 and npm workspaces. The web client connects to Convex only when `NEXT_PUBLIC_CONVEX_URL` is set; without it, the page renders setup guidance.

### 2.1 Prerequisites for Development

`.nvmrc` selects Node.js 24. Use `npm ci` at the root to install the workspace lockfile.

### 2.2 Browser Support

Playwright is configured for Chromium Desktop. No broader supported-browser matrix is declared by the current configuration.

### 2.3 Installation and Setup

Documented setup: install dependencies, run `npm run dev:backend`, select a cloud development deployment, set its URL in `apps/web/.env.local`, then run `npm run dev:web`.

### 2.4 Environment Variables

`apps/web/.env.example` lists `NEXT_PUBLIC_CONVEX_URL` (a public client URL), `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (public), `CLERK_SECRET_KEY` (private), and `CLERK_FRONTEND_API_URL` (the Clerk issuer used by Convex auth configuration). The example contains names only. Keep actual values in ignored local environment files or the appropriate service settings; never commit or share secret values. Clerk sign-in is active for the local app and approved Convex development deployment. Production credentials and issuer settings have not been configured.

### 2.5 Build and Runtime Configuration

Web production builds use `next build --webpack`; development uses `next dev`. Root scripts provide lint, typecheck, format, audit, build, and E2E checks.

### 2.6 Development Tools and Commands

Use `npm run dev:web` for the app, `npm run dev:backend` for Convex, and `npm run check` for the documented quality pipeline. Confirm the deployment before syncing backend code.

### Evidence

- [../../.nvmrc#L1](../../.nvmrc#L1)
- [../../README.md#L20](../../README.md#L20)
- [../../apps/web/.env.example#L1](../../apps/web/.env.example#L1)
- [../../apps/web/package.json#L5](../../apps/web/package.json#L5)
- [../../playwright.config.ts#L1](../../playwright.config.ts#L1)
