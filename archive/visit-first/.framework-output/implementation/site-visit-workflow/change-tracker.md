# Implementation change tracker — Site visit workflow

| Field                 | Value                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Artifact              | Aetos Flow — Site visit workflow implementation package                                                            |
| Feature               | `site-visit-workflow`                                                                                              |
| Current version       | `0.1.0-impl.1`                                                                                                     |
| Requirements consumed | `0.1.0-req.1` (accepted CONDITIONAL)                                                                               |
| Design consumed       | `0.1.0-design.1` (accepted CONDITIONAL GO)                                                                         |
| Source baseline       | Working tree inspected 2026-10-15; package authored 2026-10-16                                                     |
| Status                | Re-review GO on 2026-10-18; INC-001–003 implemented in part and synced to development; INC-003 role policy updated so owner/admin can test firm-wide and engineers remain lead-only |

## Scope and completeness

This tracker covers both the implementation plan and execution progress. See [implementation package](implementation-package.md), [codebase analysis](plan/codebase-analysis.md), and [test plan](plan/test-plan.md).

| Artifact                                                  | Status                                                                                         |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Implementation package overview and requirements coverage | Complete                                                                                       |
| Codebase analysis                                         | Complete                                                                                       |
| Test plan                                                 | Complete                                                                                       |
| INC-001 through INC-007                                   | Plans complete; INC-001–003 in progress, INC-004–007 not started                               |
| Increment status                                          | Initialized                                                                                    |
| Bugs and issues log                                       | Initialized; no implementation issues logged                                                   |
| Formal review                                             | Revalidated; GO                                                                                |
| INC-001                                                   | In progress; Clerk dev connection, owner sign-in, and protected workspace verified; production identity/recovery gates remain |
| INC-002                                                   | In progress; member access implemented and deployed; live invitation email/acceptance and human review remain |
| INC-003                                                   | In progress; project/visit preparation and mapped CSV equipment import implemented and synced to development; engineer human review and representative CSV validation remain |

## Tracked changes

|   # | Date       | Change                | Parts affected                          | Files                                                                                                                                                                                                | Summary                                                                                                                                                                                                                                                                                                                                                                                                         | Trace                                                                                            | Status                                                                         |
| --: | ---------- | --------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
|   1 | 2026-10-16 | Added                 | docs, api, ui, auth, data, build, infra | Package overview, analysis, test plan, INC-001–INC-007, status, issues log                                                                                                                           | Decomposed the approved site-visit design into seven ordered increments, documented current source/test patterns, and mapped functional requirements including explicit deferrals and pre-build owner decisions.                                                                                                                                                                                                | Requirements `0.1.0-req.1`; design `0.1.0-design.1`; inspected repository source                 | Draft assembled                                                                |
|   2 | 2026-10-18 | Review finding        | docs, ui, data, build                   | `review/implementation-package-review.md`; `review/adversarial-findings.md`; `review/edge-case-findings.md`                                                                                          | Formal pre-execution review found two Critical coverage gaps and four Important readiness findings; execution blocked pending resolution and re-review.                                                                                                                                                                                                                                                         | Requirements `0.1.0-req.1`; design `0.1.0-design.1`; seven implementation increments             | NO-GO                                                                          |
|   3 | 2026-10-18 | Modified              | docs, ui, auth, data, build, infra      | Overview, test plan, INC-001–INC-007, review reports, status                                                                                                                                         | Resolved all six review findings: explicit web/mobile state boundary, workspace navigation assignment, exact test paths, integrated Convex test command, all-or-nothing CSV import, and per-increment recovery steps. Revalidation returned GO; INC-001 execution has started.                                                                                                                                  | Requirements `0.1.0-req.1`; design `0.1.0-design.1`; re-review on 2026-10-18                     | GO; INC-001 in progress                                                        |
|   4 | 2026-10-18 | Implemented (partial) | auth, data, build, infra                | `convex/schema.ts`, `convex/access.ts`, generated Convex bindings, root test scripts, `vitest.config.mts`, `tests/convex/authorization.test.ts`, `tsconfig.tests.json`                               | Added firm and membership tables, fail-closed identity/active-membership guard, and isolated Convex authorization tests; wired the backend suite into `npm run check`. Full project check passed.                                                                                                                                                                                                               | INC-001; repository guidance; Convex official auth/testing docs                                  | In progress; backend foundation verified                                       |
|   5 | 2026-10-18 | Implemented (partial) | auth, ui, data, docs                    | `apps/web/proxy.ts`, `apps/web/src/app/providers.tsx`, `apps/web/src/app/sign-in/[[...sign-in]]/page.tsx`, `convex/auth.config.ts`, `apps/web/.env.example`, `tests/e2e/auth.spec.ts`, auth guidance | User approved Clerk setup; its CLI could not detect the nested Next.js workspace. Added the documented Clerk/Convex integration manually, including protected-route handling when configured and an honest sign-in setup screen when not configured. Updated guidance and added a sign-in smoke test. A development Clerk instance and Convex issuer are still needed; no customer-data operations are enabled. | INC-001; official Clerk Next.js and Convex integration guides                                    | In progress; integration scaffolded, live identity pending                     |
|   6 | 2026-10-18 | Implemented (partial) | auth, ui, data, docs                    | `apps/web/src/proxy.ts`, sign-in/sign-up routes, `apps/web/src/app/workspace-gate.tsx`, `convex/firms.ts`, `convex/schema.ts`, `tests/convex/firms.test.ts`, browser tests, changelog                | Connected and activated the Clerk development-to-Convex token integration, kept customer access protected, added sign-in/sign-up pages, and built first-owner firm workspace creation with server-side identity checks. The product owner registered, signed in, and created the development workspace. Member administration was implemented in the next tracked change.                                                                                   | INC-001–002; user-approved Clerk development setup; synthetic Convex, Playwright, and live owner workflow | Partial; real development sign-in and workspace creation verified |
|   7 | 2026-10-18 | Implemented (partial) | auth, ui, data, docs, build, infra       | `apps/web/src/app/firm/members/`, `apps/web/src/app/api/firm-invitations/route.ts`, `apps/web/src/app/workspace-gate.tsx`, `convex/firms.ts`, `convex/schema.ts`, `tests/convex/firms.test.ts`, `tests/e2e/firm-admin.spec.ts`, project docs, changelog | Added owner/admin member management with firm-scoped lists, Clerk email invitations, invitation acceptance, cancellation, role changes, deactivation, non-admin denial, and last-owner protection. Synced the new schema/functions to the approved development deployment; no survey-data features were exposed. User directed implementation to continue quickly with development-only changes while production identity/recovery decisions remain open. | INC-002; synthetic Convex tests, Clerk/Convex development integration, full project verification, signed-in owner page review | Partial; full automated checks pass; live invitation email/acceptance and human gate remain |
|   8 | 2026-10-18 | Implemented (partial) | api, ui, auth, data, docs, build, infra | `apps/web/src/app/projects/`, `apps/web/src/app/visits/[visitId]/prepare/`, `convex/preparation.ts`, `convex/schema.ts`, `tests/convex/preparation.test.ts`, `tests/e2e/preparation.spec.ts`, generated Convex types, project docs | Added project and visit preparation, firm/lead-enforced Convex access, an atomic first-project-and-visit save, CSV column mapping and preview, duplicate/row validation, all-or-nothing import, and preservation of original source rows/columns. Development schema and functions were synced. | INC-003; synthetic Convex tests, type/lint/build checks, six Chromium route tests | Partial; full check subsequently passed; human workflow review remains |
|   9 | 2026-10-18 | Role change (implemented) | api, ui, auth, data, docs, build, infra | `convex/preparation.ts`, project and visit screens, preparation tests, PRD, requirements permissions, security design, decision log, AIDE increment and tracker | Owners and administrators now have firm-wide engineering workflow access; engineers remain limited to visits they lead. Includes the current owner account for convenient development testing. | DEC-012; 21 synthetic tests, full project check, development Convex sync, signed-in owner Projects-page review | Implemented in development; user workflow review with CSV still remains |
|  10 | 2026-10-18 | Implemented (partial) | api, data, docs, build, infra | `convex/evidence.ts`, `convex/crons.ts`, `tests/convex/evidence.test.ts`, INC-004, increment status | Added scheduled cleanup for stale unreferenced evidence uploads that uniquely match a pending upload intent; referenced and ambiguous files are retained. | INC-004; 27 synthetic tests, full `npm run check`, development Convex sync | Partial; browser interruption recovery and human review remain |
|  11 | 2026-10-18 | Implemented (partial) | api, ui, auth, data, docs, build, infra | `convex/suggestions.ts`, suggestion/decision/state tables, review UI, `tests/convex/suggestions.test.ts`, `tests/e2e/suggestions.spec.ts`, INC-005 | Added source-linked unconfirmed suggestions, append-only engineer decisions, stale/idempotent update guards, explicit observation states, and the review page. Work proceeded at the user's direction while INC-003/004 human checks remain open. | INC-005; 31 Convex tests, full `npm run check`, development Convex sync, signed-in owner empty-state review | Partial; lead-engineer decision flow in a signed-in browser and human gate remain |

## Detailed Changes

### Change #5 — Clerk web and Convex integration scaffold

| Field          | Value                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Date           | 2026-10-18                                                                                                                     |
| Change Type    | Addition                                                                                                                       |
| Parts Affected | auth, ui, data, docs, build                                                                                                    |
| Section / File | INC-001; Clerk/Convex provider wiring, sign-in route, protected-route proxy, auth configuration, tests, and operating guidance |
| Source Version | Implementation `0.1.0-impl.1`; current codebase working tree                                                                   |

**Description:** Added Clerk's Next.js SDK and its Convex token bridge, server route protection when development credentials exist, sign-in and sign-up routes, Convex issuer configuration, an active-membership and role guard, and synthetic authorization coverage. The user approved running Clerk's setup command, but the CLI could not detect the nested Next.js workspace; the integration was added from the provider guides instead. No secrets were read or written into tracked files.

**Before:** The app had no customer identity provider; the Convex test suite checked identity and active membership but not a role allowlist.

**After:** The development Clerk issuer is connected to the approved Convex development deployment. Protected routes send signed-out users to the app's sign-in page. Authorization helpers enforce identity, active firm membership, and stored role allowlists. The first signed-in user can create a firm workspace and receives its owner membership. Survey records and file access remain unavailable until their own guarded functions are built.

**Verification:** `npm run check` passed: formatting, web/Convex/test TypeScript, lint, production dependency audit (zero high-severity findings), seven synthetic Convex authorization/workspace tests, Next.js production build, and three Playwright browser tests for protected home, sign-in, and sign-up. The development issuer sync completed; the product owner still needs to create the first user and verify an actual sign-in.

**Cross-Impact:** Updated root project guidance, architecture, environment reference, build guide, and changelog to name Clerk as the selected provider and preserve the no-customer-data-before-access-checks rule. INC-001 remains in progress pending owner sign-in verification. INC-002 is in progress; member invitations, role changes, and deactivation are not implemented.

### Change #6 — Development sign-in and first firm workspace

| Field          | Value                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Date           | 2026-10-18                                                                                                                     |
| Change Type    | Addition                                                                                                                       |
| Parts Affected | auth, ui, data, docs, build                                                                                                    |
| Section / File | INC-001–002; Clerk route configuration, firm workspace query/mutation, owner onboarding screen, tests, and AIDE status records |
| Source Version | Implementation `0.1.0-impl.1`; current codebase working tree                                                                   |

**Description:** Connected the Clerk development issuer to the approved Convex development deployment, added local sign-in/sign-up routing and a protected workspace gate, and implemented first-workspace creation with an owner membership in one Convex mutation. The authenticated owner can read their firm name and role. Added synthetic tests for unauthenticated access, valid creation, invalid names, duplicate claims, membership roles, and firm boundaries.

**Before:** Clerk integration was scaffolded but no development issuer or registration route was connected; authenticated users would encounter a preview-oriented page and there was no workspace creation function.

**After:** Development auth is connected and the Clerk Convex integration is enabled for the development instance. The product owner registered, signed in, and created the first firm workspace; the protected page displayed the owner workspace state. The first-owner claim is an assumption for development and must be confirmed before external customer use. Member administration, visits, evidence, and deliverables are not implemented.

**Verification:** `npm run check` passed after auth configuration: formatting, web/Convex/test type checks, lint, production dependency audit (zero high-severity findings), seven synthetic Convex tests, Next.js production build, and three Playwright route checks. Convex development function/auth sync completed. Live development verification: the product owner registered, signed in, created a workspace, and saw the authenticated owner state.

**Cross-Impact:** Added `convex/firms.ts`, a subject index for memberships, an authenticated workspace onboarding screen, explicit Clerk sign-up URLs, a global retry page, environment-template settings, and updates to INC-001/002, increment status, and `CHANGELOG.md`. No survey data or file functions are exposed. Local and development-deployment auth issuer settings now use Clerk's documented `CLERK_FRONTEND_API_URL` name.

### Change #7 — Firm member access and invitations

| Field          | Value                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| Date           | 2026-10-18                                                                                             |
| Change Type    | Addition                                                                                               |
| Parts Affected | auth, ui, data, docs, build, infra                                                                      |
| Section / File | INC-002; membership/invitation Convex functions, Team Access page, protected Clerk invitation endpoint |
| Source Version | Implementation `0.1.0-impl.1`; current codebase working tree                                             |

**Description:** Added firm-scoped member and pending-invitation lists, owner/admin member-access controls, role assignment, deactivation, one-time invitation acceptance, and Clerk email invitation delivery. Only owners can grant administrator access. Backend authorization is the source of truth; workspace administrators do not gain survey-data permissions.

**Before:** The first firm owner could create and view a workspace, but there was no way to add the engineer who owns site visits.

**After:** Owners can invite an engineer or administrator from `/firm/members`; administrators can invite engineers. The invitation endpoint checks the caller's Convex session and membership before sending through Clerk. Invitees receive a one-time Convex membership only after accepting the Clerk application invitation. Owners can change roles and deactivate team members; the last owner cannot be removed. Cancelled and expired tokens cannot grant a membership. No project, visit, survey, evidence, or report data is enabled.

**Verification:** `npm run check` passed after the member-access changes: formatting, TypeScript checks, lint, production dependency audit (zero vulnerabilities), 14 synthetic Convex tests, Next.js production build, and four Chromium browser tests. Convex schema and functions synced to development. The signed-in owner page was opened and reviewed; no email invite was sent during verification, so real Clerk delivery/acceptance remains unverified.

**Cross-Impact:** Added the `invitations` table and firm-scoped membership functions, protected member screen/API route, Clerk-based invite token handoff, additional authorization tests, a signed-out route test, and updates to the PRD, architecture, build guide, environment reference, AI guidance, increment records, and changelog. Production auth, account recovery, survey records, and file access remain out of scope.

### Change #8 — Project, visit, and equipment preparation

| Field          | Value                                                                                                    |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| Date           | 2026-10-18                                                                                               |
| Change Type    | Addition                                                                                                 |
| Parts Affected | api, ui, auth, data, docs, build, infra                                                                  |
| Section / File | INC-003; project/visit screens, Convex preparation functions/schema, CSV import validation, and tests   |
| Source Version | Implementation `0.1.0-impl.1`; current codebase working tree                                               |

**Description:** Implemented the first end-to-end preparation slice for an engineer to create a project and visit, review a flexible CSV import, and save the equipment list with its original row values.

**Before:** Owners could set up a firm and administer access, but engineers had no project or visit data workflow.

**After:** Engineers can create firm-scoped projects and lead-owned visits; choose equipment tag/description/location columns from a CSV; review row errors and duplicates; import valid rows atomically; and retain every source column and row number. Repeated tags at different locations are accepted. Owners/admins and other lead engineers cannot read another engineer's visit records. Development only; evidence capture, production identity, and customer launch remain out of scope.

**Verification:** The full `npm run check` passed: formatting, TypeScript, lint, zero high-severity production dependency findings, 19 synthetic Convex tests, the production Next.js build, and six Chromium route tests. The connected development Convex deployment accepted the additive schema and functions. The browser suite verified sign-in protection; it did not verify a signed-in engineer's successful project/import interaction because the only confirmed live account is the owner role.

**Cross-Impact:** Added `projects`, `siteVisits`, and `equipment` tables and firm/lead checks; project list/create and visit preparation UI; CSV parsing, validation, preview, and import; backend authorization and import tests; signed-out route tests; and updates to the PRD, build guide, changelog, increment status, and this tracker. INC-003 remains in progress pending engineer human review and a redacted pilot sample; production use remains gated.

### Change #9 — Owner/administrator engineering workflow access

| Field          | Value                                                                                                             |
| -------------- | ----------------------------------------------------------------------------------------------------------------- |
| Date           | 2026-10-18                                                                                                        |
| Change Type    | Product access decision and implementation                                                                       |
| Parts Affected | api, ui, auth, data, docs, build, infra                                                                           |
| Section / File | DEC-012; preparation authorization, owner/admin navigation, role requirements, and access tests                  |
| Source Version | Implementation `0.1.0-impl.1`; current codebase working tree                                                       |

**Description:** Owners and administrators can use engineering workflow features across their own firm. Engineers retain access only to visits they lead. Owner-level access is included so the current development account can test without creating another account.

**Before:** Preparation functions required the engineer role, so an owner or administrator could manage team membership but could not open the preparation workflow.

**After:** Convex now checks firm membership on every operation, grants firm-wide project/visit/equipment access to owners and administrators, and enforces lead assignment for engineers. The Projects screen is linked for all roles; team management is shown only to owners/administrators. The visit screen labels the lead correctly when an administrator reviews another engineer's visit.

**Verification:** `npm run check` passed: formatting, TypeScript, lint, zero high-severity production dependency findings, 21 synthetic Convex tests, production build, and six browser tests. Development Convex functions synced. The signed-in owner's Projects screen was opened and showed the project form and empty state. No live project or customer data was created during that visual check.

**Cross-Impact:** Recorded DEC-012 in the requirements decision log and updated the permission matrix, security design, front-end design, PRD, build guide, AI coding guidance, changelog, and INC-003. Evidence capture, deletion/export permissions, production identity, and pilot readiness remain future work.

### Change #10 — Scheduled cleanup of abandoned evidence uploads

| Field          | Value |
| -------------- | ----- |
| Date           | 2026-10-18 |
| Change Type    | Recovery implementation |
| Parts Affected | api, data, docs, build, infra |
| Section / File | INC-004; Convex evidence cleanup and daily cron |
| Source Version | Implementation `0.1.0-impl.1`; current codebase working tree |

**Description:** Added a daily cleanup mutation for stored files that reached Convex storage but were never registered to evidence metadata. Files must be at least 24 hours old, unreferenced by every evidence record, and uniquely match an old pending upload by size and 15-minute intent window. Ambiguous matches remain untouched.

**Before:** Closing the browser between the storage upload and metadata registration could leave an unreferenced storage object without an automated recovery path.

**After:** Convex runs the internal cleanup daily. A regression test verifies that a matching orphan is deleted while referenced and unmatched files remain available. The operation is server-internal and has no public client endpoint.

**Verification:** `npm run check` passed: formatting, TypeScript, lint, zero high-severity production dependency findings, 27 synthetic Convex tests, production build, and seven Chromium route tests. The connected development backend synced the added Convex functions.

**Cross-Impact:** Added the internal Convex cleanup function and daily cron, a synthetic cleanup regression test, and updates to INC-004, increment status, and this tracker. Browser close/reload scenarios and product-owner review remain open; unmatched or ambiguous storage files are intentionally retained.

### Change #11 — Suggestion review and engineer decisions

| Field          | Value |
| -------------- | ----- |
| Date           | 2026-10-18 |
| Change Type    | Feature implementation (partial) |
| Parts Affected | api, ui, auth, data, docs, build, infra |
| Section / File | INC-005; suggestions, engineer decisions, observation state, and review page |
| Source Version | Implementation `0.1.0-impl.1`; current codebase working tree |

**Description:** Added source-linked unconfirmed proposals, an internal-only suggestion creation boundary, append-only attributed engineer decisions, accepted-value storage separate from imported values, and explicit Not Observed versus Engineer Confirmed Missing states. The review page links back to evidence, displays change history, and shows read-only access for firm administrators; only the lead engineer can decide.

**Before:** Evidence could be reviewed, but there was no persistent proposal/decision workflow or explicit equipment observation state.

**After:** The backend enforces visit/firm/equipment/evidence linkage, lead-engineer decision access, expected revisions, and idempotency. Synthetic Convex tests cover authorization, source checks, accept/change/reject, retry/conflict behavior, append-only history, and the two observation states. The web page currently displays an empty state because no processor is approved or connected.

**Verification:** Full `npm run check` passed: formatting, TypeScript, lint, zero high-severity production dependency findings, 31 synthetic Convex tests, production build, and eight browser route tests. The signed-in owner opened the demo page and saw the test1 empty state. The browser test covers sign-in protection; a lead-engineer interactive decision flow remains unverified.

**Cross-Impact:** Added three Convex tables and internal/public suggestion functions, a lead-engineer review page linked from evidence review, focused Convex tests, a route access test, and updates to INC-005, increment status, and this tracker. Execution proceeded at the user's direction while INC-003/004 remain in progress. Human review and an authenticated lead-engineer browser fixture remain open; no AI service or suggestion generation was added.

## Formal review findings

- See [formal review report](review/implementation-package-review.md) for revalidation results and the consolidated issue list.
- All findings from the initial NO-GO have been resolved in the plan; revalidation returned GO.
- Prior NO-GO report is superseded; see the revalidation report and `increment-status.md` for execution status.
