# Test plan — Site visit workflow implementation

**Feature:** site-visit-workflow  
**Based on:** requirements 0.1.0-req.1; design 0.1.0-design.1  
**Repository gate:** npm run check (root), under Node 24

## 1. Test strategy

Use three layers:

1. **Convex function tests** prove authorization, validation, state changes, idempotency, and firm boundaries at the server boundary. INC-001 adds Vitest, convex-test, @edge-runtime/vm, and the root command before protected functions are implemented.
2. **Playwright browser tests** prove the user-visible web workflow, including preview/synthetic-data labels, loading/empty/error/success states, preparation, evidence review, and deliverable state. This is the only existing test convention and should remain the primary UI workflow test.
3. **Full repository check** runs formatting, types, lint, dependency audit, production build, and Playwright through npm run check. Run it after each meaningful increment and before release readiness. Node 24 is required by .nvmrc.

Do not create tests against real customer data. Use synthetic firms, synthetic members, fictitious project/visit/equipment records, and fake evidence. Browser tests must not infer success from UI-only state when the backend operation is required.

## 2. Coverage expectations

- Every protected Convex query/mutation/action and evidence read/write path: positive permitted case plus signed-out, wrong-firm, insufficient-role, inactive/revoked membership, and wrong-visit/lead cases as applicable.
- Every workflow transition: allowed transition, invalid transition, stale revision, duplicate retry, and concurrent/replayed request where state can be mutated.
- Every user-facing increment: Playwright checks for the principal success path and at least one relevant failure/empty state. Preserve the existing foundation test or intentionally replace it with equivalent preview coverage.
- No numeric line/branch percentage is imposed because the current repository has no coverage reporter. Prefer explicit acceptance-path coverage over a misleading global percent. Revisit numeric coverage after a test runner and coverage report are adopted.

## 3. Requirements-to-test map

| Requirement group | Primary proof | Required examples |
|---|---|---|
| FR1.1.1–FR1.1.4 firm/workspace access | Convex function tests + sign-in/workspace Playwright | Workspace creation policy; membership updates; signed-out denial; Firm A cannot access Firm B records/files; role and membership revocation |
| FR2.1.1–FR2.1.4 visit preparation | Convex tests + Playwright | Create/select project; one lead; visit ownership/readiness; CSV import is all-or-nothing: valid file imports all rows; any invalid row imports none; empty/header-only files are rejected |
| FR3.1.1–FR3.1.6 field capture/transfer | Web/backend tests; later mobile device tests | Web covers server-uploaded, processed, and reviewed states; offline device-save/reopen/retry/device-failure states are deferred to mobile; interrupted upload/finalization, duplicate retry, unmatched association, cross-firm download denial |
| FR4.1.1–FR4.1.5 evidence/suggestion review | Convex tests + Playwright | Evidence context; source-linked unconfirmed suggestion; accept/change/reject; actor/source history; Not Observed distinct from confirmed missing |
| FR5.1.1–FR5.1.4 deliverables | Convex tests + Playwright | Draft/review/publish transitions; missing approval denied; stale revision conflict; exact official revision; correction preserves prior published revision; paired publication only if product owner approves it |
| FR6.1.1–FR6.1.4 pilot measures | Convex/domain tests plus synthetic event checks | Server-recorded visit-end/completion timestamps; follow-up reason; suggestion correction/confidence; upload attempts/retries versus confirmed successes; user-reported evidence loss and its known limits |

## 4. Regression tests at risk

- tests/e2e/foundation.spec.ts covers the current home screen. Keep its assertions valid while the current home remains a sample preview; if replacing it, preserve coverage for branding, preview/sample warning, and absence of browser errors.
- Root npm run check is the only existing integrated regression command. Its format, type, lint, audit, build, and Chromium browser stages should continue to pass.
- No current test covers Convex customer data, so the protected-access suite must be added before any new customer-data function is enabled.

## 5. Fixtures and isolation

- Create deterministic fixture helpers for two firms (A and B), owner/admin and engineer identities, membership states, projects, visits, equipment, evidence metadata, suggestions, and published revisions.
- Use fake images and notes only; never copy photos, addresses, building details, customer names, tokens, or other real evidence into tests, traces, snapshots, logs, or screenshots.
- Run Convex tests in an isolated in-memory/test deployment per the selected compatible harness; clean up any remote test data if a remote environment is required.
- Use Playwright's local production server on port 3100 and deterministic seeded/demo state. Never point browser tests at a production deployment.
- Assert that denial responses do not reveal whether another firm's identifier exists.

## 6. Test modifications by increment

- **INC-001 (sign-in and firm access foundation):** add Vitest/convex-test and `npm run test:convex`; include it in root `npm run check` and the existing GitHub Actions gate. Add `tests/convex/authorization.test.ts` and `tests/e2e/auth.spec.ts` for signed-out, wrong-firm, invalid-role, revoked-membership, and valid owner/engineer cases. Preserve foundation browser smoke coverage.
- **INC-002 (firm workspace and member administration):** add `tests/convex/firms.test.ts` and `tests/e2e/firm-admin.spec.ts` for workspace policy, member roles, activation/revocation, and empty/validation states.
- **INC-003 (project, visit, and equipment preparation):** add `tests/convex/preparation.test.ts` and `tests/e2e/preparation.spec.ts` for project/visit ownership and atomic CSV import. A malformed row must leave the pre-import equipment list unchanged.
- **INC-004 (evidence upload and review):** add `tests/convex/evidence.test.ts` and `tests/e2e/evidence.spec.ts` for server upload state, association, finalization/idempotency, retrieval permissions, and review/error cases. Physical offline-device cases remain deferred with the field app.
- **INC-005 (suggestion decisions):** add `tests/convex/suggestions.test.ts` and `tests/e2e/suggestions.spec.ts` for source/actor attribution, accept/change/reject, conflict, and Not Observed/Missing distinctions.
- **INC-006 (schedule, report, review, and publication):** add `tests/convex/deliverables.test.ts` and `tests/e2e/deliverables.spec.ts` for incomplete/unapproved/stale/duplicate publication denial, history/correction, and In Review versus Published. Test paired atomic publication only if approved by the product owner.
- **INC-007 (work overview and pilot measures):** add `tests/convex/overview.test.ts` and `tests/e2e/overview.spec.ts` for firm/lead-scoped overview, KPI timestamps/retry denominators, and browser empty/loading/error/populated states.

## 7. Verification commands

| Command | Intended use | Expected result |
|---|---|---|
| npm run check | All increments and final regression gate | Exit 0; formatting, web/Convex/test types, lint, production audit, web build, and Playwright complete |
| npm run test:convex -- tests/convex/<name>.test.ts | Add in INC-001; focused backend authorization/domain tests | Exit 0; named policy/state assertions pass against isolated synthetic data |
| npm run build:web && npx playwright test tests/e2e/<name>.spec.ts | Browser verification for the changed increment | Exit 0; configured Chromium journey and relevant failure-state specs pass |
| npm run codegen | After Convex schema/function shape changes | Generated API/data model match source; generated files are not edited by hand |

`npm run check`, `npm run build:web`, `npx playwright test`, and `npm run codegen` are repository-defined today. `npm run test:convex` is added in INC-001 and wired into `npm run check`; the GitHub Actions gate already runs that check. Run the focused Playwright command after building the app. When a command depends on environment configuration, report the exact blocked part and do not claim it passed.

## 8. Manual/device verification

- For each web screen increment, walk the actual changed flow in Chromium and inspect one relevant failure state as required by repository guidance.
- Have the product owner confirm whether the screens communicate the agreed workflow and do not imply that unbuilt capabilities are available.
- Before field-app or pilot readiness, test on the selected real phone/platform: offline capture, app closure/reopen, low storage, denied camera permission, sign-out with pending items, transfer interruption, retry, device loss limitations, and server confirmation.

## 9. Gate failure policy

Automated failures block completion of that increment until fixed or explicitly recorded as an external environment blocker. Human-gate concerns about customer-data exposure, cross-firm access, false upload success, silent suggestion acceptance, or overwriting official deliverables block completion and return the increment for correction. Do not weaken the expected result just to make a check pass.
