---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0; root@0.0.0; HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree dirty. -->

## 7. Component Architecture

`HomeDashboard` is the main page-level client component and contains the sample dashboard composition. Small local helpers render status pills, metric cards, and a building icon. The reusable `Button` and `Card` primitives are defined separately but are not used by this dashboard.

### 7.1 Component Hierarchy

The hierarchy is root layout → provider wrapper → `/` page → `HomeDashboard` → dashboard sections and `BackendStatus`.

### 7.2 Component Documentation Template

`StatusPill`, `MetricCard`, and `Building2Icon` are file-local helpers. `BackendStatus` separates the Convex status message from sample project rendering.

### Evidence

- [../../apps/web/src/app/home-dashboard.tsx#L81](../../apps/web/src/app/home-dashboard.tsx#L81)
- [../../apps/web/src/app/home-dashboard.tsx#L183](../../apps/web/src/app/home-dashboard.tsx#L183)
- [../../apps/web/src/app/backend-status.tsx#L13](../../apps/web/src/app/backend-status.tsx#L13)
- [../../apps/web/src/components/ui/button.tsx#L1](../../apps/web/src/components/ui/button.tsx#L1)
- [../../apps/web/src/components/ui/card.tsx#L1](../../apps/web/src/components/ui/card.tsx#L1)
