# INC-006 verification — 2026-11-04

**State:** implemented and checked on the developer Mac. Human gate pending: the product owner has not reviewed the impact wording, disposition states or the signed-in screens.
**Source:** working tree on `codex/inc-001-project-register`, local checkpoint commit only; nothing pushed, merged or deployed.

## What was built

- `convex/schema.ts`: `projectDeliverables` (title, discipline, owner, rooms, systems, equipment context), `projectImpactLinks` (change proposal ↔ deliverable, `suggested` or `manual`, basis text, disposition, reason, actor, time) and an append-only `projectImpactEvents`.
- `convex/projectImpact.ts`
  - `createDeliverable` / `updateDeliverable`: owner must be able to open the project (`OWNER_NOT_ON_PROJECT` otherwise).
  - `suggestImpacts`: links a change to deliverables that list the equipment or cover its room or system; idempotent; the basis names what matched.
  - `linkDeliverable`: a person links a deliverable with a written basis.
  - `recordDisposition`: updated, not affected, needs clarification or waived, each with a mandatory reason. Only on an approved change. The assigned owner or a named reviewer / firm owner / administrator may answer; a waiver needs a reviewer or firm owner/administrator.
  - `reopen`: puts an answered impact back to open with a reason.
  - `forChange`, `deliverables`, `summary`, `timeline` (filters: equipment, room, system, discipline, status, date range, deliverable). `summary.allClear` is false while any approved change has an open or needs-clarification impact.
- `convex/access.ts`: `subjectHasProjectAccess`.
- UI: `/projects/[id]/impact` (deliverables, timeline with filters); each pending or approved change in change review shows "Potentially affected deliverables" with the disposition form; register header links to "Change impact".

## Checks (2026-11-04)

- `tests/convex/project-impact.test.ts`: 6 tests pass (suggestion and scoping, dispositions with reasons and all-clear, authority and waiver rules, pending changes carry no required answer, timeline filters, owner access).
- Full `npm run check` on the Mac exited 0: format, types, lint, audit, **79 backend tests**, build, **13 browser tests**. `npx convex dev --once` synced the development deployment (new tables and indexes).
- Signed-in browser walkthrough: not run.

## Decisions made while building (routine, reversible)

1. Deliverables are minimal in INC-006 (title, discipline, owner, context). INC-007 extends the same table with stages, reviewers and due dates.
2. Impact requirements apply only to approved changes; pending changes may be linked but cannot be answered.
3. A later change to the same equipment raises its own impact; an earlier "updated" answer does not cover it.
4. "All clear" is worded as "every linked impact has an answer", never as "nothing else is affected".

## Human gate (not yet done)

See [INC-006](INC-006.md): impact wording, accountable reason for "not affected", and whether owners understand why a deliverable appears.
