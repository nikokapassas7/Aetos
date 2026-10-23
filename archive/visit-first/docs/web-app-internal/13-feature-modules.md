---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0, root@0.0.0, HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree contained uncommitted changes. -->
## 13. Feature Modules

### 13.1 Home dashboard

The only implemented product surface is the root route (`/`) rendered by `HomeDashboard`. It presents five static sample projects, summary counts, status distribution, review callout, search, and status filters. Project objects and status labels are module constants; the search and filter values are local React state, and `useMemo` derives the visible list. There are no project detail, visit, equipment, evidence, review, report, or billing feature modules in the current source tree. The dashboard itself labels the content sample data and sign-in unavailable.

Navigation links point to in-page anchors (`#overview`, `#projects`, `#visits`), not separate application routes. The dashboard also renders the backend status component, which performs only the public health query when configured.

**Evidence:** Dashboard implementation and route wiring: [`home-dashboard.tsx`](../../apps/web/src/app/home-dashboard.tsx), [`page.tsx`](../../apps/web/src/app/page.tsx), [`backend-status.tsx`](../../apps/web/src/app/backend-status.tsx).

### 13.2 Tickets feature

No ticket feature, ticket route, ticket data model, or ticket API exists. “Projects” and “site visits” shown in the dashboard are static sample records, not persisted business entities. Product workflows described in the PRD remain planned scope and are not evidence of implementation.

**Evidence:** The current Convex schema is empty and the dashboard uses a local constant: [`schema.ts`](../../convex/schema.ts), [`home-dashboard.tsx`](../../apps/web/src/app/home-dashboard.tsx).
