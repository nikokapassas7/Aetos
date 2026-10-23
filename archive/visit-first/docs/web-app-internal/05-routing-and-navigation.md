---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0; root@0.0.0; HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree dirty. -->

## 5. Routing and Navigation

The current App Router surface has one page route: `/`. Dashboard navigation uses in-page anchors, not additional Next.js routes. No route groups, dynamic segments, middleware, or auth guards were found.

### 5.1 Route Configuration

`apps/web/src/app/page.tsx` renders the home dashboard. `layout.tsx` provides the root HTML document and metadata.

### 5.2 Navigation Guards and Protection

The sidebar links target `#overview`, `#projects`, and `#visits`. There is no route-level access control in the scaffold.

### 5.3 Route Parameters and Query Strings

The app does not currently read route parameters or query strings. Search and status filtering are local dashboard state.

### Evidence

- [../../apps/web/src/app/page.tsx#L1](../../apps/web/src/app/page.tsx#L1)
- [../../apps/web/src/app/layout.tsx#L10](../../apps/web/src/app/layout.tsx#L10)
- [../../apps/web/src/app/home-dashboard.tsx#L250](../../apps/web/src/app/home-dashboard.tsx#L250)
- [../../apps/web/src/app/home-dashboard.tsx#L363](../../apps/web/src/app/home-dashboard.tsx#L363)
