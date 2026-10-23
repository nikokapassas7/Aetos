---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0; root@0.0.0; HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree dirty. -->

## 10. Error Handling and Logging

Current feedback is limited to backend setup and status text. No shared error boundary, telemetry client, or application logging service appears in the scanned source.

### 10.1 Error Handling Strategy

If no Convex URL is configured, `BackendStatus` tells the developer which local variable to set. While the health query is unresolved it shows a checking message; after resolution it renders the returned status.

### 10.2 Logging

No explicit rejected-query branch or app-wide error boundary/logging integration appears in the current web source. The Playwright smoke test captures uncaught page errors for that test.

### Evidence

- [../../apps/web/src/app/backend-status.tsx#L6](../../apps/web/src/app/backend-status.tsx#L6)
- [../../tests/e2e/foundation.spec.ts#L4](../../tests/e2e/foundation.spec.ts#L4)
