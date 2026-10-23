---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0; root@0.0.0; HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree dirty. -->

## 6. State Management

The dashboard uses component-local React state; there is no global client store or persistence layer in the checked-in web source. Convex React state is used only for the health query.

### 6.1 State Architecture

`HomeDashboard` owns `query` and `filter` with `useState`; `useMemo` derives visible sample rows from both values.

### 6.2 State Slices / Modules

The hard-coded `projects` array is the dashboard data source. Counts and status groupings are computed from that array; state is not persisted across reloads.

### 6.3 Accessing State in Components

`BackendStatus` subscribes to `api.health.status` with `useQuery`. This query is connection status only and does not populate dashboard state.

### Evidence

- [../../apps/web/src/app/home-dashboard.tsx#L36](../../apps/web/src/app/home-dashboard.tsx#L36)
- [../../apps/web/src/app/home-dashboard.tsx#L183](../../apps/web/src/app/home-dashboard.tsx#L183)
- [../../apps/web/src/app/backend-status.tsx#L6](../../apps/web/src/app/backend-status.tsx#L6)
