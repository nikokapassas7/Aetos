---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0; root@0.0.0; HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree dirty. -->

## 9. Authentication and Authorization

Customer sign-in and firm authorization are not configured. The preview explicitly says sign-in is unavailable, and the current UI does not apply route guards or permissions. The public health query exposes only a readiness literal.

### 9.1 Authentication Flow

No authentication flow is implemented in the web client: there is no sign-in route, auth provider, session handling, or customer identity integration.

### 9.2 Authorization

No authorization guards are present around the home page or backend query. Project guidance prohibits customer-data queries until identity, firm membership, and permission checks exist.

### Evidence

- [../../apps/web/src/app/home-dashboard.tsx#L359](../../apps/web/src/app/home-dashboard.tsx#L359)
- [../../apps/web/.env.example#L4](../../apps/web/.env.example#L4)
- [../../AGENTS.md#L5](../../AGENTS.md#L5)
- [../../README.md#L31](../../README.md#L31)
