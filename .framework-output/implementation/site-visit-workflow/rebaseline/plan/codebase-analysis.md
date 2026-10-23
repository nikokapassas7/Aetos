# Codebase analysis — project equipment/spec workspace

## Scope

The first increments touch the Next.js project workspace, Convex schema/domain functions/access checks, and existing Convex/browser tests. They do not touch mobile apps, external integrations, deployment infrastructure, accounting, or native Revit tooling.

## Affected modules and actual patterns

| Area | Current source/pattern | Planned extension |
|---|---|---|
| Schema | `convex/schema.ts` uses `defineTable`, `v` validators, compound indexes; project and equipment rows carry `firmId`; current equipment also has `visitId` | Add project-owned equipment/location/system/source/spec/change entities or equivalent normalized records, with bounded project indexes and validators. Keep legacy visit tables/snapshots. |
| Access | `convex/access.ts` has `requireIdentity`, `requireFirmMembership`, `requireFirmRole` | Add reusable project read/edit/review helpers validating project parent `firmId`, role, active membership, and reviewer rights. Do not duplicate checks per client. |
| Project/visit operations | `convex/preparation.ts` holds project/visit creation, CSV parse/preview/import, access helper; uses Convex queries/mutations and explicit error codes | Reuse parser/preview conventions; add project-register import/commit path that is idempotent and preserves raw rows. Do not promote visit import rows implicitly. |
| Evidence | `convex/evidence.ts` uses upload-intent → storage upload URL → pending record → confirmation/finalization, size/type checks, idempotent retry, association history, reviewed state | Extend association to project equipment only after new canonical model; preserve visit relationship and actual upload state. |
| Suggestions/decisions | `convex/suggestions.ts` stores source evidence IDs, proposed values, revision/idempotency; human decisions are explicit | Reuse provenance/state-transition patterns for project spec change review; keep visit-specific field validators separate or migrate carefully. |
| Deliverables | `convex/deliverables.ts` builds immutable revisioned visit schedule/report snapshots, checks expected revision/idempotency, role access | Keep historical snapshots unchanged; later add project design deliverables separately. |
| Web project UX | `apps/web/src/app/projects/projects-workspace.tsx` uses `useQuery`/`useMutation`, `Authenticated`/`Unauthenticated`/`AuthLoading`, local form state, `role=alert/status`, Next links and shared Button | Evolve project surfaces to project-centric navigation and register. Follow query loading/skip and typed API conventions. |
| Visit preparation/review | `apps/web/src/app/visits/**` contains CSV preparation, evidence review, suggestion review | Keep as supporting visit route; link evidence to project record in later increments. |
| Firm/admin | `convex/firms.ts`, `apps/web/src/app/firm/**` implement firm workspace/membership/invitation | Extend role semantics only if needed; do not bypass current admin flows. |
| Tests | `tests/convex/*.test.ts` uses Vitest + `convex-test`, `convexTest(schema, import.meta.glob(...))`, fixture identities, and explicit rejection assertions; `tests/e2e/*.spec.ts` uses Playwright | Add focused test files per domain and a browser project-register workflow using existing test conventions. |
| Commands | `npm run test:convex`; `npm run test:e2e`; `npm run check` combines format, typecheck, lint, production audit, Convex tests, web build and browser tests | Use focused checks while iterating; run full check and browser path before declaring slice complete. |

## Existing constraints and integration strategy

- App data access flows through generated API in `convex/_generated/api`; codegen script is `npm run codegen`.
- Auth uses Clerk identity connected to Convex. Test authorization with `convex-test`; no new client-side permission authority.
- CSV parser currently caps 1 MB and 500 rows, validates duplicate row keys by tag+location and stores original header/value arrays. New project import must add review of ambiguous asset matches and not reuse tag as global identity.
- Existing records and substantial uncommitted changes are present. Do not reset, clean, or format unrelated files. Scope code edits to relevant modules and preserve worktree state.
- Before editing Next.js code, follow `apps/web/AGENTS.md` and consult installed version-specific Next docs. For Convex changes, follow `.agents/skills/site-visit-convex/SKILL.md`; for web work, follow `.agents/skills/site-visit-web/SKILL.md`.

## Test data

Use synthetic firms/users/projects and synthetic equipment/source rows. Do not reuse or introduce actual Kintrel, Rogers, Quasar, or other customer evidence into tests or fixtures.
