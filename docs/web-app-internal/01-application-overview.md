---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0; root@0.0.0; HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree dirty. -->

## 1. Application Overview

The repository is a foundation for a commercial mechanical site-survey product. The implemented web surface is a preview dashboard, not yet a working survey workflow. Product docs distinguish intended scope from implemented behavior.

### 1.1 What This Application Is

Product material describes preparation, evidence capture, reconciliation, and deliverables for mechanical engineering firms. The repository currently implements a starter web view.

### 1.2 Key Features

The current view shows hard-coded sample projects and visit statuses. Sign-in, firm access, equipment capture, AI processing, exports, and billing are future milestones.

### 1.3 Technology Stack

The web workspace uses Next.js 16.3.8, React 19.3.0, and Convex 1.46.0. Root TypeScript is 5.9.3; styling uses Tailwind CSS 4 and local shadcn conventions.

### 1.4 Architecture Pattern

The implemented flow is a Next.js App Router page rendering a client-side dashboard. An optional Convex provider enables a health query when the deployment URL is configured.

### 1.5 Core Architecture Decisions and Rationale

Architecture and PRD documents describe future choices, including customer auth and a mobile client. Treat those as planned until matching code exists. The current Convex schema is empty.

### 1.6 Dependencies and External Services

The web package depends on Base UI, class-variance-authority, lucide-react, Tailwind tooling, and Convex. No AI provider or customer identity SDK is wired into the current app code.

### Evidence

- [../../README.md#L3](../../README.md#L3)
- [../../apps/web/package.json#L1](../../apps/web/package.json#L1)
- [../../apps/web/src/app/home-dashboard.tsx#L36](../../apps/web/src/app/home-dashboard.tsx#L36)
- [../../convex/schema.ts#L1](../../convex/schema.ts#L1)
- [../../docs/mvp1-prd.md#L21](../../docs/mvp1-prd.md#L21)
