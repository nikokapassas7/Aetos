# Aetos — MEP project workspace implementation package (rebaseline)

**Feature:** `site-visit-workflow` (feature identity retained; product scope rebaselined)  
**Package version:** 0.2.0-impl.1  
**Flow:** Brownfield  
**Requirements:** [Requirements package](../../../../docs/site-visit-workflow/requirements-package/requirements-package.md) (conditional GO)  
**Design:** [Design package](../../../../docs/site-visit-workflow/solutions-package/design/rebaseline/00-index.md) (conditional GO)  
**Status:** INC-001 completed with owner sign-off on 2026-10-20. INC-002 implemented and under final workflow/human review; remaining increments have not started.

## Product outcome

Build a project workspace for MEP design teams that keeps the current, approved equipment and specification record easy to find by room, system, and equipment; links values to their source and revision; and connects changes to affected deliverables. The workspace complements Revit and existing document tools. It is not a ticket board. Field observations reconcile into the record as supporting evidence. Package issue/transmittals follow after the core workflow.

## Package contents

- [Codebase analysis](plan/codebase-analysis.md) — current implementation seams and reuse.
- [Test plan](plan/test-plan.md) — unit, authorization, migration, browser, and human workflow checks.
- [INC-001–INC-010](.) — ordered increments; each uses the canonical eight-section shape.
- [Increment status](increment-status.md) — execution state for this rebaseline.
- [Issues log](bugs-and-issues-log.md) — issues discovered during implementation.
- [Change tracker](change-tracker.md) — package decisions and revisions.

## Ordered build plan

| Order | Increment | Outcome | Priority | Depends on |
|---:|---|---|---|---|
| 1 | [INC-001 Project-owned record and access](INC-001.md) | Project-level equipment records with firm/role access and migration-safe schema. | P0 | — |
| 2 | [INC-002 Source-linked specifications and history](INC-002.md) | Current approved values with source, revision, superseded history, and provenance. | P0 | 001 |
| 3 | [INC-003 Import and legacy visit bridge](INC-003.md) | Seed the project record from equipment data and preserve visit workflow compatibility. | P0 | 001–002 |
| 4 | [INC-004 Room/system companion](INC-004.md) | Quickly browse/filter the active equipment schedule while designing. | P0 | 001–003 |
| 5 | [INC-005 Selection change review](INC-005.md) | Propose equipment/spec changes and review their sources before acceptance. | P1 | 001–004 |
| 6 | [INC-006 Deliverable impact and change history](INC-006.md) | Identify potentially affected outputs and record human dispositions. | P1 | 005 |
| 7 | [INC-007 Design stages and assignments](INC-007.md) | Configure stage-based deliverables and assign engineering work in context. | P2 | 001, 006 |
| 8 | [INC-008 Reviews and readiness](INC-008.md) | Discipline/peer review, blockers, and package readiness without Kanban framing. | P2 | 007 |
| 9 | [INC-009 Site reconciliation](INC-009.md) | Reconcile observed field conditions and evidence into reviewed project records. | P3 | 001–006 |
| 10 | [INC-010 Issue package/transmittal log](INC-010.md) | Issue approved permit/tender packages and retain recipient, date, revision, and receipt trail. | P4 | 006–008 |

P0 is the first usable project workspace. P1 makes changes traceable. P2 adds engineering-native coordination. P3/P4 are later capabilities; they do not gate learning from the core workspace. Size labels inside increments are rough solo-builder planning estimates, not commitments.

## Execution rules and gates

1. Execute in order unless a dependency-free increment is explicitly split and reviewed.
2. Keep customer records/evidence out of development and previews; use synthetic or redacted material.
3. Preserve firm and role authorization in Convex, provenance, human approval, and accurate storage/review states.
4. Read `apps/web/AGENTS.md` and its referenced Next.js guidance before web code changes; read applicable coding standards before touching code.
5. For each increment, run the listed focused checks and the repository `npm run check`; inspect the changed UI in a browser and report anything blocked.
6. Before real customer data, require a separately reviewed identity, recovery, permissions, retention, and operations gate.
7. Do not add Revit writeback, AI auto-approval, external transmittal integrations, or production release work by implication; those need explicit design scope.

## Known limitations

The source-linked live record and workflow are hypotheses grounded in the user's limited first-hand site-reconciliation experience and public competitor material, not validated market demand. The plan deliberately starts with manual/import-based sources and does not claim a universal MEP standard. Firm-specific stage templates and discipline norms must remain configurable. AI extraction can suggest values only; a qualified human owns engineering decisions.

## Revision

This rebaseline supersedes the older visit-first implementation sequence as the current plan. Historical execution records remain in the original package files; the rebaseline status tracker is separate to avoid rewriting that history.
