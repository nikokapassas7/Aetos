# Technology stack

## Current stack to retain for the first slice

| Concern | Current choice | Decision |
|---|---|---|
| Web application | Next.js App Router 16.3.8, React 19.3.0, TypeScript | Retain. Follow version-specific Next.js guidance in `apps/web/AGENTS.md` before editing UI code. |
| UI styling/components | Tailwind CSS 4, local shadcn/Base UI conventions | Retain existing component system; do not introduce a second UI library. |
| Backend/data | Convex 1.46.x, TypeScript, generated typed API | Retain; place domain rules and authorization in Convex. Exact resolved patch versions are in `package-lock.json`. |
| Identity | Clerk Next.js integration (manifest range `^7.9.17`) connected to Convex | Retain current integration for dev; verify production account recovery, firm/project roles, and access before customer data. |
| File storage | Existing Convex storage IDs for evidence | Retain for first slice if source file size/retention limits meet pilot needs; evaluate document size and lifecycle before promising broad document library. |
| Test stack | Vitest/convex-test and Playwright; repository `npm run check` | Retain and add focused coverage per vertical slice. |
| Runtime | `.nvmrc` specifies Node 24 | Retain current project runtime. |

## Dependency posture

Do not upgrade the stack as part of the product pivot. Use lockfile-resolved versions and project conventions. Avoid adopting a PDF parsing/OCR/AI vendor, BIM SDK, or mobile framework for P0. If imports require new formats, first test a narrow parser or client-side preflight and confirm file handling/security implications.

## Versioning note

Manifest ranges for Convex, Clerk, Tailwind, and developer tooling are not strict pins. `package-lock.json` is the reproducible resolved version source for implementation. Recheck against the committed lockfile at the start of each implementation increment; do not silently update dependencies as part of feature work.
