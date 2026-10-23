---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0, root@0.0.0, HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree contained uncommitted changes. -->
## 24. Appendix A: Architecture Diagram

The diagram shows only connections evidenced by source. The optional browser-to-Convex connection depends on `NEXT_PUBLIC_CONVEX_URL`; the only current query is the public health status. No customer data or authentication flow is present.

```mermaid
flowchart LR
  Browser[Browser]
  Next[Next.js App Router
apps/web/src/app/page.tsx]
  Dashboard[HomeDashboard
static sample records
local search and filter state]
  Provider{NEXT_PUBLIC_CONVEX_URL set?}
  ConvexProvider[Convex React Provider]
  Health[Convex health.status
public literal: ready]
  Schema[Convex schema
empty]

  Browser --> Next --> Dashboard
  Dashboard --> Provider
  Provider -->|yes| ConvexProvider --> Health
  Provider -->|no| LocalOnly[Render without Convex provider]
  Health -. no customer data .-> Schema
```

**Evidence:** Route, provider, query, and schema: [`page.tsx`](../../apps/web/src/app/page.tsx), [`providers.tsx`](../../apps/web/src/app/providers.tsx), [`health.ts`](../../convex/health.ts), [`schema.ts`](../../convex/schema.ts).
