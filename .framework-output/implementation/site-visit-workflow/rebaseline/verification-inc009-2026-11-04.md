# INC-009 verification — 2026-11-04

**State:** implemented and checked on the developer Mac. Human gate pending (field engineer can leave an association unresolved, a discrepancy stays a proposal, nothing is shown as confirmed missing).
**Source:** working tree on `codex/inc-001-project-register`, local checkpoint commit only; nothing pushed, merged or deployed.

## What was built

- `convex/schema.ts`: `visitTargets` (project equipment a visit plans to check), `siteDiscrepancies` (observation, project-value snapshot, evidence names, status, linked proposal), optional `projectEquipmentId` on evidence and its association history, proposal `origin: "visit"` with `discrepancyId`, index `by_visit` on visit/project links.
- `convex/siteReconciliation.ts`: `setTargets`, `record` (idempotent; unknown location stays `unresolved`; evidence must be uploaded, not pending; "not observed" carries no value and can never be proposed), `resolveEquipment`, `dismiss`, `propose` (creates a visit source citing the evidence and sends the observed value through the INC-005 `createProposal`, so a named project reviewer decides), `forVisit` (flags when the project value has moved since the observation; shows the not-observed notice).
- `convex/evidence.ts`: `setAssociation` accepts a project equipment link, validated against the visit's project; history keeps it.
- `convex/projectChanges.ts`: `createProposal`, `equipmentIn`, `snapshot` exported for reuse; proposals can originate from a visit.
- BUG-002 resolved: `preparation.importEquipmentCsv` refuses with `VISIT_ROWS_LINKED` once any visit row is linked to a project record; the visit page explains it.
- UI: `/visits/[id]/reconcile` (planned equipment, record an observation, observation list with send-to-review, match, dismiss), link from evidence review; change review labels "From site visit".

## Checks (2026-11-04)

- `tests/convex/site-reconciliation.test.ts`: 6 tests pass (observation to proposal with record untouched until approval, snapshot kept; not-observed stays a note; unknown location and pending uploads; lead/project-scope access and evidence association; linked-row re-import refused).
- Full `npm run check` on the Mac exited 0: **92 backend tests**, build, **16 browser tests**. Dev backend synced.
- Signed-in browser walkthrough: not run.

## Decisions made while building

1. BUG-002: block re-import once rows are linked, rather than carry links over by key.
2. A site observation cites a per-observation project source ("Site visit: …"); the reviewer still must mark it checked before a spec value can be approved (register fields only need a cited source).
3. "Confirmed missing" is not offered in this flow; the existing visit decision flow keeps it.

## Human gate (not yet done)

See [INC-009](INC-009.md).
