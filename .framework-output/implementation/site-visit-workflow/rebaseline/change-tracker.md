# Change tracker — MEP project workspace implementation rebaseline

| Field | Value |
|---|---|
| Artifact | Aetos MEP project workspace implementation package |
| Feature identity | `site-visit-workflow` retained for continuity |
| Version | 0.2.0-impl.1 |
| Requirements | Requirements package 0.2.0, conditional GO |
| Design | Design package 0.2.0, conditional GO |
| Source baseline | Current repository inspected during this planning pass |
| Status | INC-001, INC-002 and INC-004 completed with owner sign-off; INC-003 and INC-005 completed with owner sign-off |

## Changes

| Date | Change | Basis | Result |
|---|---|---|---|
| 2026-10-20 | Replaced visit-first roadmap with a project-owned MEP equipment/spec record, source-linked changes, room/system lookup, engineering-stage assignments, and supporting site reconciliation. | User direction; existing implementation inspection; requirements and design rebaseline. | Ten ordered increments and separate execution tracker created. |
| 2026-10-20 | Kept issue-package/transmittal logging as the final increment. | User requested it as a future capability, outside the current core. | INC-010 covers approved package, recipient, issue date, revision, and receipt record; portal integrations remain excluded. |
| 2026-10-30 | INC-005 adds register-field proposals and the named project reviewer role. | INC-003 matching decision (matched rows wait for human-reviewed change); approval-authority decision of 2026-10-28. | Matched import differences can be sent to review; spec approvals require a named reviewer. |
| 2026-11-07 | Planned project home, milestone timeline and Projects list refocus as INC-011 to INC-014 (not built). | Owner feedback that the app is too site-visit centric; product direction ranks site visits P3. | See project-home-plan.md; open questions for the owner before INC-012. |

## Review conditions carried forward

- Preserve source lineage, explicit freshness/superseded states, migration safety, and human acceptance.
- Keep stages/templates configurable; do not imply one universal MEP design process.
- Potentially affected deliverables require human disposition.
- Synthetic data only until identity, recovery, authorization, and production operations receive their required review.

## Change #3 — INC-001 implementation verification

| Field | Value |
|---|---|
| Date | 2026-10-20 |
| Change Type | Source Update |
| Parts Affected | api, ui, auth, data, build, docs |
| Section / File | INC-001; increment-status.md; verification-2026-10-20.md; convex/deliverables.ts; tests/e2e/project-register.spec.ts |
| Source Version | 0.2.0-impl.1; existing dirty working tree on codex/inc-001-project-register; no commit created |
| Verified | Automated repository checks passed; connected signed-in workflow and human review pending |

**Description:** Verified the existing project-owned register implementation and preserved local work. Removed the untyped database override and callback in the legacy deliverable helper; explicitly selected schedule-row fields to remove an unused binding. This resolves all 61 lint errors without changing deliverable authorization or state transitions. Moved the existing register sign-in protection test into the exact file named by INC-001; it remains a signed-out smoke test, not connected creation coverage.

**Before:** Tracker incorrectly said no rebaseline implementation had started and described a full lint blocker. The register browser test lived in preparation.spec.ts while the increment named a missing file.

**After:** Tracker records passing full checks and the remaining signed-in and human gates. Fresh preview on port 3001 displays the development sign-in form; the original port-3000 process is preserved.

**Verification:** Full `npm run check` passed: formatting, typecheck, lint, audit (zero vulnerabilities), 42 backend tests, production build, 9 Chromium tests. Focused register suite: 6 passed. See verification report for limits.

**Cross-Impact:** Existing visit/deliverable regression suite passes. No new schema/functions were introduced in this pass, so no deployment/codegen was needed. INC-002 remains unstarted; KB closing handoff and PR packaging await increment closure. No customer evidence or production records used.

## Change #4 — Connected development verification

| Field | Value |
|---|---|
| Date | 2026-10-20 |
| Change Type | Source Update |
| Parts Affected | api, data, auth, docs |
| Section / File | Convex development deployment and generated bindings; INC-001 verification/status |
| Source Version | 0.2.0-impl.1; working tree on codex/inc-001-project-register |
| Verified | Full repository check and connected owner create/reload workflow pass; human gate pending |

**Description:** After the user signed in, identified missing deployed register functions and synced the existing code with `npx convex dev --once` to the configured development deployment. Created one synthetic project without visits and two synthetic equipment records, checked blank validation and incomplete indicators, and confirmed persistence after reload. Existing project/visit records were preserved.

**Verification:** Fresh full repository check passed after sync (42 backend tests, 9 Chromium smoke tests, format/types/lint/audit/build). Live browser checked empty, error, loading, success, incomplete, and reload states. Engineer and cross-firm isolation remain backend-tested rather than verified with separate browser identities. Human review remains pending; no increment closure or KB handoff claimed.

**Cross-Impact:** Development schema/functions and generated bindings now agree. No production deployment, evidence upload, role changes, or customer data used. INC-002 remains unstarted.

## Change #5 — INC-001 closure and INC-002 start

- Date: 2026-10-20. Source version: 0.2.0-impl.1; preserved dirty working tree on codex/inc-001-project-register.
- User response “proceed.” confirms all three INC-001 human-gate items surfaced immediately before it. INC-001 completed following full check, signed-in workflow, and human review.
- INC-002 started in dependency order. Role decision: active project engineers may propose; owners/admins review. Unknown permissions deny. Source revision metadata is immutable; availability checks and approvals are append-only. Concurrent approval requires the expected current approval ID; new proposals do not replace current. No automatic source freshness or URL retrieval.
- Parts affected: api, auth, data, ui, docs.

## Change #6 — INC-002 implementation and verification

| Field | Value |
|---|---|
| Date | 2026-10-20 |
| Change Type | Addition |
| Parts Affected | api, ui, auth, data, docs |
| Section / File | convex/schema.ts, convex/access.ts, convex/projectSpecifications.ts, generated bindings, equipment-specifications.tsx, project-register.tsx, project-specifications.test.ts, verification/status |
| Source Version | 0.2.0-impl.1; working tree on codex/inc-001-project-register |
| Verified | Full check: 47 backend tests, 9 browser smoke tests, format/types/lint/audit/build; signed-in synthetic source/revision/approval/reload workflow; human gate pending |

**Description:** Added immutable source metadata, append-only availability checks, typed value revisions and explicit owner/admin approvals with expected-current conflict protection. UI separates current/proposed/unverified/superseded states and keeps inaccessible sources visibly flagged. No proposal automatically becomes current. Numeric units are required and recorded, not converted. New actor labels improve readable provenance; stable audit IDs remain available.

**Cross-impact:** Existing visit/evidence/deliverable tests pass; no legacy rows or snapshots rewritten. Development backend synced and generated types refreshed. No production/customer evidence used. INC-003 and later increments remain in planned order. Updated build-guide current-status note and changelog. Five failing tests preceded implementation; focused and full suites now pass.

INC-001 KB closure: updated configured sibling KB component catalog, project-register component, schema-context notes, graph and change tracker. Graph validation passed (5 components). Baseline commit stamps retained explicitly because source work is uncommitted. No hook declarations were found at closing boundaries.

## Change — Signed-in workspace shell (UI integration, no new increment)

| Field | Value |
|---|---|
| Date | 2026-10-23 |
| Change Type | Modification |
| Parts Affected | ui, build |
| Section / File | components/workspace-shell.tsx, components/theme-script.ts, theme-toggle.tsx, app/layout.tsx, workspace-home.tsx, workspace-gate.tsx, projects/*, firm/members/*, visits/*; package.json (next 16.4.3) |
| Source Version | 0.2.0-impl.1; commits cc4b0ec (checkpoint), f8ef699 and follow-up on codex/inc-001-project-register |
| Verified | `npm run check` passes (format, types, lint, prod audit 0 vulnerabilities, 47 Convex tests, build, 9 browser smoke tests). Signed-in development session (owner): Home metrics from listProjects, Projects, equipment register, specifications/history, Team access, visit preparation in light and dark; theme persists across navigation/reload; synthetic SYN-AHU-UI-01 record saved and persisted after reload; validation error, unknown project (not-found) and malformed visit id (error boundary) states shown. |

**Description:** Refined dashboard sidebar/header extracted into a shared signed-in shell used by every authenticated screen. Signed-in Home replaces sample metrics with counts derived from `preparation.listProjects` (projects, visits, equipment lists needed/added). Preview role selector and sample data remain only in the Clerk-less preview. Unbuilt features (room/system lookup, reports) shown as Planned. Theme applied by a pre-paint inline script; no hydration mismatch. Next.js upgraded 16.3.8 → 16.4.3 for GHSA-2464-fhr4-w9xw, GHSA-p3m5-59mp-jv5r, GHSA-673q-mjm6-r5xr.

**Cross-impact:** No Convex functions, schema or permissions changed; access checks remain server-side. INC-002 human gate still pending; no increment status changed. Engineer and administrator roles were not exercised in the browser (only an owner session was available).

## Change #7 — INC-004 room/system lookup (before INC-003)

| Field | Value |
|---|---|
| Date | 2026-10-24 |
| Change Type | Source Update |
| Parts Affected | api, ui, data, docs |
| Section / File | convex/projectLookup.ts, convex/lookupKeyValues.ts, convex/lookupSeed.ts, convex/schema.ts (by_project indexes), convex/projectRegister.ts (export getMissingFields), generated api bindings, projects/[projectId]/equipment/*, project-register.tsx, workspace-shell.tsx, globals.css (warning token), tests/convex/project-lookup.test.ts, tests/e2e/project-register.spec.ts; INC-004, refinement, status, verification-inc004-2026-10-24.md |
| Source Version | 0.2.0-impl.1; local checkpoint commit on codex/inc-001-project-register |
| Verified | 56 backend tests (9 new), format, types, lint, prod audit pass in a clean working copy. Mac-side build, smoke suite and development sync recorded in the verification file. Signed-in browser walkthrough and human gate pending. |

**Description:** Bounded, permission-scoped lookup over the project record: one search box (tag, type, model, room, system, approved value text), discipline/area/room/system/status filters, Room or System grouping with unassigned groups shown last, up to four configured key values per equipment type, five distinct value states, duplicate-tag and missing-field indicators, pagination, compact second-monitor view, and inline INC-002 detail. Internal synthetic seed for tests and the human gate. Dependency on INC-003 removed per the refinement.

**Cross-impact:** Additive indexes only; no rows rewritten. Existing tests pass. No real data. Key-value table, room-first grouping and the 30-second target are provisional product assumptions awaiting the product owner.

## Change #8 — INC-004 human gate passed

| Field | Value |
|---|---|
| Date | 2026-10-28 |
| Change Type | Source Update |
| Parts Affected | docs |
| Section / File | increment-status.md, verification-inc004-2026-10-24.md, INC-004-refinement.md, change-tracker.md; docs/product-direction.md, CHANGELOG.md, docs/capability-map/status.json |
| Source Version | 0.2.0-impl.1; local commit on codex/inc-001-project-register |
| Verified | Product owner reviewed the running demo: lookup under 30 s, key values per type, room-first grouping all confirmed. |

**Description:** Recorded the INC-004 human gate. The provisional assumptions (key-value table, room-first grouping, 30-second target, lookup before import) are now confirmed. INC-004 marked completed.

**Cross-impact:** Docs only; no code, schema or deployment change. The 30-second target was judged by the product owner, not stopwatch-timed against a file-search baseline. INC-002 human gate still pending; INC-003 next in order.

## Change #9 — INC-002 closed and approval authority decided

| Field | Value |
|---|---|
| Date | 2026-10-28 |
| Change Type | Source Update |
| Parts Affected | docs |
| Section / File | increment-status.md, verification-inc002-2026-10-20.md, INC-005.md, change-tracker.md; docs/product-direction.md, CHANGELOG.md, docs/capability-map/status.json |
| Source Version | 0.2.0-impl.1; local commit on codex/inc-001-project-register |
| Verified | Product owner approved and closed the INC-002 review ("approve it close it move on"). No separate stopwatch or checklist results were recorded. |

**Description:** Recorded the INC-002 human gate as passed; INC-002 marked completed. Recorded the product-owner decision that technical-value approval authority is a named project reviewer. The current code still lets firm owners and administrators approve spec values and only the lead engineer decide visit suggestions, so a code change to a named-reviewer role is a follow-up not yet scheduled.

**Cross-impact:** Docs only; no code, schema or deployment change. INC-003 import is in progress separately. INC-005 carries the approval-authority decision forward.

## Change #10 — INC-003 project schedule import and visit bridge

| Field | Value |
|---|---|
| Date | 2026-10-28 |
| Change Type | Source Update |
| Parts Affected | api, ui, data, docs |
| Section / File | convex/csv.ts (extracted parser), convex/preparation.ts (uses it), convex/projectImport.ts, convex/projectRegister.ts (export field limits/normaliser), convex/schema.ts (3 tables, widened event action), generated api bindings, projects/[projectId]/import/*, equipment-lineage.tsx, project-register.tsx, tests/convex/project-import.test.ts, tests/e2e/project-register.spec.ts, sample-data/inc003-*.csv; INC-003 status, verification-inc003-2026-10-28.md, BUG-002 |
| Source Version | 0.2.0-impl.1; local checkpoint commit on codex/inc-001-project-register |
| Verified | 66 backend tests (10 new), format, types, lint, prod audit and web build pass in a clean working copy. Mac `npm run check`, development sync, signed-in walkthrough and human gate pending. |

**Description:** CSV schedule import into the project register with preview, column mapping, server-side row classification, explicit human resolution of shared-tag matches, idempotent commit, per-row outcomes, raw row and file lineage, resolution of unresolved rows later, retry by re-importing a corrected file, and a human-chosen link from legacy visit equipment rows to project records.

**Cross-impact:** Additive schema only; existing visit CSV import unchanged and its tests pass. Matching rules and "matched rows do not update fields" are provisional product rules listed in the verification file. Synthetic data only.

## Change #11 — INC-003 review closed and import matching rules accepted

| Field | Value |
|---|---|
| Date | 2026-10-30 |
| Change Type | Source Update |
| Parts Affected | docs |
| Section / File | increment-status.md, verification-inc003-2026-10-28.md, change-tracker.md; docs/product-direction.md, CHANGELOG.md, docs/capability-map/status.json |
| Source Version | 0.2.0-impl.1; local commit on codex/inc-001-project-register |
| Verified | Product owner: "no just proceed". No separate walkthrough results recorded; automated and Mac checks from Change #10 stand. |

**Description:** INC-003 marked completed. The matching rules are accepted: a shared tag alone never links rows, and a matched row leaves record values unchanged until human-reviewed changes in INC-005.

**Cross-impact:** Docs only; no code, schema or deployment change. BUG-002 (visit re-import can orphan a link) stays open for INC-009.


## Change #12 — INC-006 deliverable impact and change timeline

| Field | Value |
|---|---|
| Date | 2026-11-04 |
| Change Type | Source Update |
| Parts Affected | api, ui, data, docs |
| Section / File | convex/schema.ts (3 tables), convex/projectImpact.ts, convex/access.ts (`subjectHasProjectAccess`), generated api bindings, projects/[projectId]/impact/*, changes/impact-panel.tsx, project-page.tsx, tests/convex/project-impact.test.ts, project-fixture.ts, tests/e2e/project-changes.spec.ts; INC-006 status, verification-inc006-2026-11-04.md |
| Source Version | 0.2.0-impl.1; local checkpoint commit on codex/inc-001-project-register |
| Verified | Mac `npm run check` passed (79 backend tests, 13 browser tests, build); dev backend synced. Human gate pending. |

**Description:** Minimal project deliverables, suggested and manual links from approved changes, owner dispositions with mandatory reasons and authority-only waivers, unresolved-impact all-clear check, and a filtered project change timeline.

**Cross-impact:** Additive schema. INC-007 extends `projectDeliverables`; INC-008 readiness reads `impactStatus`. Synthetic data only.


## Change #13 — INC-007 stages, templates and assignments

| Field | Value |
|---|---|
| Date | 2026-11-04 |
| Change Type | Source Update |
| Parts Affected | api, ui, data, docs |
| Section / File | convex/schema.ts (4 tables/fields), convex/projectDelivery.ts, convex/projectImpact.ts, generated api bindings, projects/[projectId]/delivery/*, app/work/*, workspace-shell.tsx (My work), tests/convex/project-delivery.test.ts, tests/e2e/project-delivery.spec.ts; INC-007 status, verification-inc007-2026-11-04.md |
| Source Version | 0.2.0-impl.1; local checkpoint commit on codex/inc-001-project-register |
| Verified | Mac `npm run check` passed (83 backend tests, 15 browser tests, build); dev backend synced. Human gate pending. |

**Description:** Versioned templates, project stage copies, deliverable ownership, reassignment history, stage view and My work.

**Cross-impact:** Additive schema (optional deliverable fields). INC-006 `updateDeliverable` no longer changes owner (use `assign`). Synthetic data only.


## Change #14 — INC-008 output review, blockers and readiness

| Field | Value |
|---|---|
| Date | 2026-11-04 |
| Change Type | Source Update |
| Parts Affected | api, ui, data, docs |
| Section / File | convex/schema.ts (3 tables, deliverable `required`), convex/projectReview.ts, convex/projectDelivery.ts (`logEvent` exported), generated api bindings, delivery/review-panel.tsx, tests/convex/project-review.test.ts; INC-008 status, verification-inc008-2026-11-04.md |
| Source Version | 0.2.0-impl.1; local checkpoint commit on codex/inc-001-project-register |
| Verified | Mac `npm run check` passed (87 backend tests, 15 browser tests, build); dev backend synced. Human gate pending. |

**Description:** Revision-locked output submissions and reviewer decisions, dependencies with cycle refusal, blockers, required/optional deliverables and a stage readiness summary that includes change impact dispositions.

**Cross-impact:** Additive schema. Synthetic data only.


## Change #15 — INC-009 site reconciliation

| Field | Value |
|---|---|
| Date | 2026-11-04 |
| Change Type | Source Update |
| Parts Affected | api, ui, data, docs |
| Section / File | convex/schema.ts (2 tables, evidence and proposal fields), convex/siteReconciliation.ts, convex/evidence.ts, convex/projectChanges.ts (exports, visit origin), convex/preparation.ts (BUG-002), visits/[visitId]/reconcile/*, tests/convex/site-reconciliation.test.ts; INC-009 status, BUG-002, verification-inc009-2026-11-04.md |
| Source Version | 0.2.0-impl.1; local checkpoint commit on codex/inc-001-project-register |
| Verified | Mac `npm run check` passed (92 backend tests, 16 browser tests, build); dev backend synced. Human gate pending. |

**Description:** Visit observations reconcile into the project record as reviewable proposals; evidence can reference project equipment; BUG-002 closed by refusing re-import of linked visit lists.

**Cross-impact:** Additive schema. Visit evidence, suggestions and published packages are unchanged. Synthetic data only.


## Change #16 — INC-010 issue packages and manual transmittal log

| Field | Value |
|---|---|
| Date | 2026-11-04 |
| Change Type | Source Update |
| Parts Affected | api, ui, data, docs |
| Section / File | convex/schema.ts (4 tables), convex/projectTransmittals.ts, generated api bindings, projects/[projectId]/issues/*, tests/convex/project-transmittals.test.ts, tests/e2e/project-transmittals.spec.ts; INC-010 status, verification-inc010-2026-11-04.md |
| Source Version | 0.2.0-impl.1; local checkpoint commit on codex/inc-001-project-register |
| Verified | Mac `npm run check` passed (96 backend tests, 17 browser tests, build); dev backend synced. Human gate pending. |

**Description:** Immutable issue package snapshots of accepted revisions with an authorised-override rule, a manual transmittal log with receipt events, and reissue history.

**Cross-impact:** Additive schema. Reads INC-006 impact status and INC-008 submissions. No external integration. Synthetic data only.

