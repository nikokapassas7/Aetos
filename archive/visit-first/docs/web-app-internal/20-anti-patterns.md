---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0, root@0.0.0, HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree contained uncommitted changes. -->
## 20. Anti-Patterns

### 20.1 Common Mistakes to Avoid

- Treating the dashboard sample projects or status values as persisted customer records; they are hard-coded in the client component.
- Treating the public `health.status` query as authentication or authorization; it returns only a public literal.
- Adding customer data queries or file access before customer identity, firm membership, and server-side permission checks exist, as repository guidance explicitly prohibits this.
- Treating the PRD’s planned survey, evidence, AI, reporting, billing, or mobile capabilities as implemented behavior.
- Claiming that an unconfigured deployment, accessibility audit, or production security control exists without source evidence.

**Evidence:** Sample data, public health query, and project guidance: [`home-dashboard.tsx`](../../apps/web/src/app/home-dashboard.tsx), [`health.ts`](../../convex/health.ts), [`AGENTS.md`](../../AGENTS.md).
