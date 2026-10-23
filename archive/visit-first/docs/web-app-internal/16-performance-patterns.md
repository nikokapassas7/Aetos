---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0, root@0.0.0, HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree contained uncommitted changes. -->
## 16. Performance Patterns

The application uses Next.js App Router and renders the root page through the app route. The home dashboard is a client component because it uses React state, memoization, browser scrolling, and interactive controls. No custom bundle budgets, performance telemetry, or measured performance results were found in scope.

**Evidence:** Route and client component: [`page.tsx`](../../apps/web/src/app/page.tsx), [`home-dashboard.tsx`](../../apps/web/src/app/home-dashboard.tsx).

### 16.1 Code Splitting

No explicit `dynamic()` import, lazy-loaded feature module, or route-level loading boundary was found. Next.js build behavior is configured through the standard workspace scripts; any framework defaults are not claimed here as a measured optimization.

### 16.2 Memoization

`HomeDashboard` uses `useMemo` to derive projects matching the current search string and status filter. Counts are separately computed from the static `projects` constant during render. No React memoized components or `useCallback` usage was found in the app source inventory.

**Evidence:** Memoized filtering: [`home-dashboard.tsx`](../../apps/web/src/app/home-dashboard.tsx).
