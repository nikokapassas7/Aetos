# Site Visit repository guidance

This repository is a small, web-only foundation for a commercial mechanical site-survey product. The [PRD](docs/mvp1-prd.md) describes the intended full product, including a later field app; the [build guide](docs/build-guide.md) describes the implementation sequence. Neither document means a feature is already built. Check the code before making claims about working behavior.

## Architecture

- `apps/web`: Next.js App Router for firm setup, visit preparation, review, reporting, and billing administration.
- The Expo / React Native field app described in the PRD is a later milestone. There is no mobile app in the current scaffold.
- `convex`: shared data model and server-side business rules for both clients.
- Use the generated, typed Convex API for application data. Add a Next.js route only when an external callback or platform integration actually needs one.
- Keep clients thin. Do not duplicate access rules or reconciliation logic in web and mobile.
- Convex Auth is the planned customer sign-in approach, but authentication and firm authorization are **not configured yet**. Convex CLI login only authenticates the developer to a deployment. Do not add customer-data queries or file access until customer identity, firm membership, and permission checks are in place.

## Product invariants

- An engineer accepts or rejects AI suggestions. AI never silently makes an engineering conclusion.
- Keep raw evidence and source attribution for extracted fields and accepted changes.
- Distinguish device-saved, queued, server-uploaded, processed, and reviewed states. Never equate a local save with a successful upload.
- `Not Observed` does not mean missing. Only a human can confirm missing equipment.
- MVP scope is mechanical equipment surveys with one engineer owning a visit. Prefer a simple, reviewable workflow over speculative platform features.

## Development workflow

Read the appropriate repository skill in `.agents/skills/` when working on web, Convex, or verification. Read `apps/web/AGENTS.md` before editing Next.js code; it points to the versioned local Next.js documentation. Keep `AGENTS.md`, `CLAUDE.md`, and skills in Git so other agents can use the same guidance.

Keep code in the narrowest place that owns it. Put routes and route-specific UI under `apps/web/src/app`, reusable UI primitives under `apps/web/src/components/ui`, and shared data rules and access checks under `convex`. Group Convex functions by product domain as features arrive. Add a shared package or mobile workspace only when code actually needs it; do not scaffold future layers in advance.

- Turn a plain-English feature request into a few observable acceptance criteria. Infer routine implementation choices from the existing stack; ask only when a missing product decision or access materially blocks the work.
- Build the smallest complete slice. For data-backed features, connect the real UI to Convex, authentication, and server-side permissions, with loading, error, empty, and success states. A disconnected screen or mock dataset is a prototype, not a completed feature.
- Add focused tests for meaningful behavior and regressions. For code changes, run `npm run check` (format, types, lint, production dependency audit, build, and browser smoke test) plus any feature-specific tests. Do not add tests that merely repeat implementation.
- Exercise changed UI in a browser against the implemented workflow, including the relevant failure states. If required configuration or access prevents verification, state what remains unverified rather than claiming completion.
- Finish with a plain-English explanation of what works, how to try it, the checks performed, and any remaining limitations. Update the PRD or build guide when a product decision changes.
- After the initial repository is published, keep each change reviewable on a feature branch and pull request. Do not claim a slice is ready to merge until the relevant checks and real workflow have been verified; describe any blocked verification in the pull request.

