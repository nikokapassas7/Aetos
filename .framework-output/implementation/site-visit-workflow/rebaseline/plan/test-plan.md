# Test plan — project equipment/spec workspace

## Strategy

Use `convex-test` integration tests as the primary proof for data invariants, access checks, import idempotency, revisions, and state transitions. Use Playwright for the actual web lookup/change/review journey against the development Convex deployment. Component-level visual tests are not a substitute for the connected workflow. Preserve current visit evidence and deliverable regression tests while records move to project scope.

## Requirement-to-test coverage

| Requirements | Convex integration | Browser E2E | Human review |
|---|---|---|---|
| FR-P0-001, 007 | Project ownership, firm boundary, role permissions, cross-project denial | Create/open project; unauthorized user cannot view | Confirm project model works without creating a visit |
| FR-P0-002 | parser, file/row limits, preview, duplicate/ambiguous rows, commit idempotency, partial failure | Preview, map, resolve, import, retry | Confirm import effort is acceptable and raw lineage legible |
| FR-P0-003, 006 | value validation, source lineage, revision append, current/superseded state, human decision audit | Open source, inspect values/history | Engineer confirms current answer and source can be verified |
| FR-P0-004, 005 | indexed project queries, filter logic, permission isolation | Search by room/system/tag; loading/empty/error states | Engineer completes fixed lookup tasks |
| FR-P1-001–005 | proposal state transitions, expected revision conflict, source freshness, impact disposition | propose/review/filter/confirm impact | Reviewer confirms values/status and change impact context |
| FR-P2-001–006 | template versioning, assignment access, review revision lock, readiness rules, dependency errors | configure/assign/submit/review/readiness | PM and engineer confirm workflow is engineering-native |
| FR-P3-001–003 | project asset association, upload state, discrepancy proposal, not-observed vs missing | attach evidence, reconcile discrepancy | Field engineer confirms visit remains supporting |
| FR-P4-001–002 | immutable package snapshot, recipient/delivery event/reissue | create/log/reissue package | PM confirms issue history matches real process |

## Data-integrity and access cases

- Duplicate equipment tags across rooms/buildings; missing tags; room rename and unresolved location.
- Repeated import, altered source, malformed row, partial parse/commit, unknown columns, unsupported format.
- Numeric/text values, units, incompatible units, empty value, same-revision conflicting source, stale source, inaccessible source.
- Two proposals against one expected revision; reviewer loses rights mid-review; rejected/withdrawn proposal; approval correction via new event.
- Cross-firm/project read/write, inactive/removed membership, engineer attempting reviewer-only action, foreign storage ID.
- Evidence pending/uploaded/reviewed; retry mismatch; failed upload; wrong association; `Not Observed` vs `Confirmed Missing`.
- Historical visit package remains byte-for-byte semantically stable after project record linking/migration.
- Project/stage template change after project start; accepted deliverable subsequently revised; deleted/archived dependency.

## Commands and expected results

- `npx vitest run --config vitest.config.mts tests/convex/project-register.test.ts` — focused register invariants and authorization pass.
- `npx vitest run --config vitest.config.mts tests/convex/project-import.test.ts` — import parsing, idempotency, ambiguity, and recovery pass.
- `npx vitest run --config vitest.config.mts tests/convex/project-changes.test.ts` — revision, approval, conflict, source freshness, and impact rules pass.
- `npx playwright test tests/e2e/project-register.spec.ts --project=chromium` — connected lookup workflow passes with expected empty/error/access-denied states.
- `npm run test:convex` — complete current and new Convex tests pass.
- `npm run check` — repository format, types, lint, production dependency audit, tests, production build, and browser smoke suite pass. Run before a product slice is declared complete; report blocked checks explicitly.

## Fixtures and isolation

Create new fixture helpers only as needed under `tests/convex` and synthetic project records; use the existing fixture style of `convexTest`, `import.meta.glob`, `withIdentity`, and per-test firm membership. Do not add production data or require live external vendor APIs. Browser tests use the configured local server and development identity workflow already present.

## Execution evidence — 2026-10-20

INC-001 and INC-002 signed-in creation/source/revision/history workflows were verified manually in Chrome against the configured development deployment. The current Playwright project-register test is a signed-out route-protection smoke test; it does not automate connected detail/history behavior yet. Five focused source/specification Convex tests cover domain invariants and authorization; full current backend suite has 47 passing tests. Keep this distinction when interpreting the planned browser expectations above.
