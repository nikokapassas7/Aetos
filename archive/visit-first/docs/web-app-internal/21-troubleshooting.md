---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0, root@0.0.0, HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree contained uncommitted changes. -->
## 21. Troubleshooting

### 21.1 Common Issues and Solutions

| Symptom | Source-grounded explanation / action |
|---|---|
| Dashboard says to set `NEXT_PUBLIC_CONVEX_URL` | The browser Convex provider is omitted when the variable is absent. Set it in `apps/web/.env.local` to connect to the intended Convex deployment. |
| Backend status remains “Checking…” | When configured, the component subscribes to `api.health.status`; `undefined` is rendered as the checking state. Confirm the URL points to a running deployment with generated API available. |
| Sign-in or real project data is unavailable | This is expected in the current preview: customer sign-in is not configured and dashboard content is sample data. |
| Playwright cannot start its target server | The config expects a production build to be started on port 3100; run the documented E2E script, which builds before Playwright. |

**Evidence:** Provider, status UI, E2E setup, and preview notice: [`providers.tsx`](../../apps/web/src/app/providers.tsx), [`backend-status.tsx`](../../apps/web/src/app/backend-status.tsx), [`playwright.config.ts`](../../playwright.config.ts), [`home-dashboard.tsx`](../../apps/web/src/app/home-dashboard.tsx).
