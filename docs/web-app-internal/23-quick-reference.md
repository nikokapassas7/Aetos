---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0, root@0.0.0, HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree contained uncommitted changes. -->
## 23. Quick Reference

### 23.1 Command Cheat Sheet

| Task | Command |
|---|---|
| Start web development server | `npm run dev:web` |
| Start Convex development | `npm run dev:backend` |
| Generate Convex API types | `npm run codegen` |
| Build web app | `npm run build:web` |
| Run web lint | `npm run lint` |
| Run type checks | `npm run typecheck` |
| Run E2E (builds first) | `npm run test:e2e` |
| Run repository check chain | `npm run check` |

**Evidence:** Root scripts: [`package.json`](../../package.json).

### 23.2 Component Development Checklist

- Keep route-specific UI under `apps/web/src/app` and reusable primitives under `apps/web/src/components/ui`, per repository guidance.
- Read `apps/web/AGENTS.md` and the matching installed Next.js version documentation before editing Next.js code.
- Use typed Convex APIs for app data. Do not introduce customer-data access before identity and permission checks are implemented.
- Preserve semantic markup and accessible names demonstrated in the current UI.
- Add focused tests for meaningful behavior when implementing features, following repository guidance.

### 23.3 Feature Development Checklist

- Define observable acceptance criteria and distinguish implemented behavior from PRD/build-guide plans.
- Place shared data rules and authorization in Convex; keep clients thin.
- For data-backed functionality, provide real loading, error, empty, and success states.
- Preserve source attribution and human review for AI-suggested engineering conclusions, as specified by product invariants.
- Update product documentation when a product decision changes and verify changed workflows in a browser.

**Evidence:** Repository and product guidance: [`AGENTS.md`](../../AGENTS.md).
