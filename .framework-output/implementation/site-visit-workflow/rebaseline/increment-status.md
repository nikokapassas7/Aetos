# Increment status — MEP project workspace rebaseline

**Package:** 0.2.0-impl.1  
**Current state:** INC-001, INC-002, INC-003 and INC-004 completed after product-owner sign-off. INC-005–010 not started. INC-004 was built before INC-003 on seeded synthetic data.

| ID | Increment | Status | Notes |
|---|---|---|---|
| INC-001 | Project-owned record and access | completed | Completed 2026-10-20. Full automated check passes (42 backend tests, 9 browser smoke tests); signed-in synthetic project/equipment creation and reload verified. User “proceed.” confirms the three surfaced human-gate items. Existing visit workflow preserved. KB update records working-tree provenance without claiming a merged commit. |
| INC-002 | Source-linked specifications and history | completed | Completed 2026-10-28 after product-owner review ("approve it close it move on"). Implemented and development-synced. Full check passes: 47 Convex tests, 9 browser smoke tests, format/types/lint/audit/build. Live signed-in verification: source A/B citations, typed 20/22-ton values, explicit approvals, superseded history, uncited-model rejection, inaccessible-source warning, and persistence after reload. Five focused source/specification tests pass. Manual source checks, no file ingestion/automatic freshness. See verification-inc002-2026-10-20.md. |
| INC-003 | Import and legacy visit bridge | completed | Completed 2026-10-30. Implemented 2026-10-28. `projectImport.preview/commit/resolveRow` (server-side classification: new, ambiguous by shared tag, deterministic source-ID match, already-imported raw row, invalid), idempotent commit, raw rows and file metadata kept, partial-failure reporting and corrected-file retry, visit-equipment bridge that leaves visit/evidence/deliverable data unchanged; `/projects/[id]/import` and source-row lineage on the register. 10 new backend tests. Mac `npm run check` passed (66 Convex tests, 11 browser tests, build) and dev backend synced (commit da30f41). Product owner closed the review on 2026-10-30 ("no just proceed") and accepted the matching rules, without a recorded hands-on walkthrough of the sample files. See verification-inc003-2026-10-28.md. |
| INC-004 | Room/system companion | completed | Completed 2026-10-28. Built 2026-10-24 before INC-003 on synthetic seed data (`projectLookup.search`, `/projects/[id]/equipment` with compact view, `lookupSeed.seedSyntheticProject`). Full check passes (56 Convex tests, 10 browser tests, build). Product owner reviewed the running demo and confirmed: lookup under 30 s, key values per type, room-first grouping. The 30 s target was judged by the product owner, not stopwatch-timed against a file-search baseline. See verification-inc004-2026-10-24.md. |
| INC-005 | Selection change review | not-started | Human-reviewed proposals; no auto-approval. |
| INC-006 | Deliverable impact and change history | not-started | Impact is a review prompt, not an assertion that every output is affected. |
| INC-007 | Design stages and assignments | not-started | Configurable engineering workflow, not Kanban. |
| INC-008 | Reviews and readiness | not-started | Readiness summaries do not replace professional sign-off. |
| INC-009 | Site reconciliation | not-started | Supporting path for observed conditions and evidence. |
| INC-010 | Issue package/transmittal log | not-started | Later capability; no external portal integration in this increment. |

## Status vocabulary

`not-started`, `in-progress`, `completed`, `blocked`, `on-hold`. Mark an increment completed only after its automated checks, human workflow review, and binary success criteria pass.
