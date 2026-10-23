---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0, root@0.0.0, HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree contained uncommitted changes. -->
## 22. Glossary

| Term | Meaning in the current source |
|---|---|
| Convex | Backend platform dependency used by the web client and co-located backend source. |
| Health status | The public `health.status` query returning the literal `ready`; it is not an identity or authorization check. |
| Sample data | Static project and visit-status records declared in `home-dashboard.tsx` and shown with an explicit preview notice. |
| Source snapshot | The web workspace version and repository commit/working-tree state recorded in each document header. |
| Web workspace | The npm workspace at `apps/web`, package `@site-visit/web`, version `0.1.0`. |

**Evidence:** Glossary terms are grounded in manifests and implementation: [`apps/web/package.json`](../../apps/web/package.json), [`home-dashboard.tsx`](../../apps/web/src/app/home-dashboard.tsx), [`health.ts`](../../convex/health.ts).
