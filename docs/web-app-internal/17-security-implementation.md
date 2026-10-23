---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0, root@0.0.0, HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree contained uncommitted changes. -->
## 17. Security Implementation

Authentication and firm authorization are not configured. The visible dashboard explicitly presents sample data and says sign-in is unavailable. The Convex schema is empty; the only Convex function is a public health query returning the literal `ready`, with a source comment that it exposes no customer data. This must not be treated as a secure customer-data application or used to expose customer records.

**Evidence:** Auth status, public health query, and schema: [`README.md`](../../README.md), [`health.ts`](../../convex/health.ts), [`schema.ts`](../../convex/schema.ts), [`home-dashboard.tsx`](../../apps/web/src/app/home-dashboard.tsx).

### 17.1 Security Practices

The environment example contains only `NEXT_PUBLIC_CONVEX_URL`; it notes customer login is not configured. No app-level token storage, login route, authorization guard, customer data query, or firm access rule appears in the inspected app and Convex source. The health query is public and returns no customer data. Deployment TLS, CORS, CSP, CSRF controls, and production secret handling are not established by this source snapshot.

### 17.2 Sensitive Data Handling

No customer data model or customer-data flow is implemented in the current schema and dashboard. The five dashboard records are hard-coded sample content. Do not infer that future captured survey evidence, customer records, or credentials have defined storage protections from this scaffold.

**Evidence:** Configuration and source: [`apps/web/.env.example`](../../apps/web/.env.example), [`schema.ts`](../../convex/schema.ts), [`home-dashboard.tsx`](../../apps/web/src/app/home-dashboard.tsx).
