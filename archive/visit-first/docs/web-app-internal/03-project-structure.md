---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0; root@0.0.0; HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree dirty. -->

## 3. Project Structure

The repository is a single npm workspace project with a Next.js app under `apps/web` and the Convex backend at the root. Generated Convex bindings live under `convex/_generated/` and are excluded from source extraction.

### 3.1 Folder Organization

`apps/web/src/app` holds the App Router page, root layout, providers, dashboard, backend status, and global CSS. `apps/web/src/components/ui` contains local UI primitives; `apps/web/src/lib` contains utility exports.

### 3.2 Naming Conventions

`convex/` contains the schema and health query. `convex/_generated/` contains generated API/server/data-model bindings.

### 3.3 Module and Dependency Registration

Root `package.json` declares the `apps/*` npm workspace and orchestrates web, Convex, formatting, typechecking, linting, audit, and E2E scripts.

### Evidence

- [../../README.md#L47](../../README.md#L47)
- [../../package.json#L1](../../package.json#L1)
- [../../apps/web/package.json#L1](../../apps/web/package.json#L1)
- [../../convex/schema.ts#L1](../../convex/schema.ts#L1)
