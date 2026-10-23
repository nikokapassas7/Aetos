---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0; root@0.0.0; HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree dirty. -->

## 4. Architecture and Design Patterns

The current request path is browser → Next.js `/` route → `HomeDashboard`. The dashboard renders local fixtures. `BackendStatus` optionally runs the typed Convex `health.status` query through a provider; no customer-domain data flows through the backend yet.

### 4.1 High-Level Architecture

`Home` in the App Router returns `HomeDashboard`; the root layout wraps children in `Providers`.

### 4.2 Data Flow

When `NEXT_PUBLIC_CONVEX_URL` is truthy, `Providers` creates a `ConvexReactClient` and supplies `ConvexProvider`. Without the URL, it renders children without a provider.

### 4.3 Key Design Patterns

`BackendStatus` queries `api.health.status`. The server function returns the literal `"ready"`; the current schema defines no tables. Dashboard project data is not fetched from Convex.

### Evidence

- [../../apps/web/src/app/page.tsx#L1](../../apps/web/src/app/page.tsx#L1)
- [../../apps/web/src/app/providers.tsx#L6](../../apps/web/src/app/providers.tsx#L6)
- [../../apps/web/src/app/backend-status.tsx#L6](../../apps/web/src/app/backend-status.tsx#L6)
- [../../convex/health.ts#L5](../../convex/health.ts#L5)
- [../../convex/schema.ts#L4](../../convex/schema.ts#L4)
