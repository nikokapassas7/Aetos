# Current process map (known fragments and explicit unknowns)

## User-reported fragments

1. Engineer starts or continues a design project and needs equipment/specification numbers during design.
2. Equipment selection changes over time; the engineer must establish which selection is current and which specification sheet contains its values.
3. In some evaluations, old equipment lists and drawings must be reconciled against site photos, nameplates, and posted room drawings.
4. Photos, nameplates, equipment lists, and drawing updates require consolidation and rework.

## Current software workflow (source-observed)

1. Firm member opens the authenticated web workspace.
2. An authorized member creates or opens a firm project.
3. Project setup creates or opens a site visit.
4. An equipment list is imported into the visit; source row/header/value data are retained.
5. Evidence is uploaded and associated to visit equipment or a location.
6. Suggestions, if present, are reviewed through explicit engineer decisions.
7. A revisioned schedule/report snapshot moves through draft, review, approval, and publish states.

This is the behavior represented in the current code, not a claim that the proposed rebaseline is built. See `codebase-discovery.md`.

## Proposed future flow (hypothesis to validate)

1. Project manager creates a project plan with disciplines, design stages, milestone dates, and expected deliverables.
2. Engineers open a project companion view while working in Revit/CAD and find current approved equipment/spec values by room, system, tag, and discipline; every value links to its source and revision.
3. A selection change is recorded with reason, proposer, reviewer/approval state, supporting source, and affected rooms/systems/equipment.
4. The system shows potentially affected deliverables, assigned owners, and review work for a human to confirm; it does not claim it can infer every drawing impact automatically.
5. Project manager assigns/rebalances scoped engineering work against stages and deliverables; engineers see their due work and required inputs in context, not as a generic ticket queue.
6. Site observation or field evidence can create a discrepancy against the current project record. A qualified human decides whether to accept, reject, or defer the proposed update.
7. Approved deliverable packages can later be issued externally through an audited transmittal flow (deferred scope).

## Unknowns to resolve through discovery

- How firms structure phases and deliverables across mechanical, electrical, plumbing, and project types.
- Who owns equipment schedule accuracy and selection approval, and whether a formal approver exists.
- Which sources are authoritative (Revit schedules, specifications, submittals, spreadsheets, equipment schedules, emails, client standards).
- Whether project teams will enter/curate a parallel record or require automatic synchronization from Revit/BIM and document systems.
- How much task assignment is formal vs. handled in meetings, email, or a project management system.
- Whether budgets, hours, staffing, and timesheets belong in this product or should remain with Deltek/Monograph/BQE/other ERP tools.
- The smallest project type and firm size where the workflow repeats often enough to justify adoption.
