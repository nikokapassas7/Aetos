---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0; root@0.0.0; HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree dirty. -->

## 8. API Integration

The only current app-to-backend call is the typed Convex query `api.health.status`. There are no customer-data queries, mutations, actions, file-storage operations, or external REST/GraphQL integrations in the current scaffold.

### 8.1 API Service Architecture

`BackendStatus` imports the generated `api` and calls `useQuery(api.health.status)`.

### 8.2 API Endpoints Consumed

The query takes no arguments, returns the literal `"ready"`, and has no customer data. The schema is `defineSchema({})`.

### 8.3 Error Handling

The client URL is read from `NEXT_PUBLIC_CONVEX_URL`. Without it, the provider is not mounted and `BackendStatus` shows setup guidance.

### Evidence

- [../../apps/web/src/app/backend-status.tsx#L1](../../apps/web/src/app/backend-status.tsx#L1)
- [../../convex/health.ts#L5](../../convex/health.ts#L5)
- [../../convex/schema.ts#L4](../../convex/schema.ts#L4)
- [../../apps/web/src/app/providers.tsx#L6](../../apps/web/src/app/providers.tsx#L6)
