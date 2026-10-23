# Prioritized feature list

Priorities are product-owner recommendations based on one founder’s examples and a public-source competitor scan. They are not customer-validated. “P0” is the first value slice; each later capability depends on proving the previous layer.

## P0 — Current equipment/spec record (first complete slice)

1. Project-owned equipment register independent of any visit.
2. Organize and search by project, building/area, room, system, discipline, equipment tag/type/model.
3. Curated key values with explicit units and typed value kinds (text, number, date, selection/reference).
4. For each active value, show source document/evidence, source revision/date, location within source where known, and current/approved state.
5. Import representative equipment schedules (CSV/XLSX after confirming supported formats); preserve raw row/headers/source file and flag ambiguous/duplicate matches for human resolution.
6. Equipment/detail view plus compact second-monitor lookup surface and fast search/filter.
7. Version history: current, proposed, superseded; actor, time, reason, previous/new value, source, reviewer decision.
8. Firm/project authorization and audit history for all records/files.

**Why first:** This resolves the strongest described pain and establishes the core data model. Prove current-value lookup before building broad PM workflows.

## P1 — Selection change and deliverable impact

1. Propose a selection/value change with reason and source.
2. Explicit technical review: approve, edit, reject, or request clarification.
3. On approval, promote new value and retain prior approved value as superseded.
4. Link a change to potentially affected rooms, systems, equipment, and project deliverables.
5. Require a human owner to confirm impact and record reviewed/updated/not-affected disposition.
6. Change timeline and recent project changes with filter by discipline, date, room/system, and status.

## P2 — MEP stage and deliverable coordination

1. Configurable firm/project stage templates and deliverable types.
2. Project stage schedule/matrix showing deliverables, discipline, owner, reviewer, due date, status, dependencies, and required inputs.
3. Assign engineer/reviewer to deliverable or scoped design work linked to system/equipment/room.
4. Review/return/accept workflow with comments and history.
5. Deliverable readiness checks and blockers that summarize required inputs, open changes, and reviews.
6. Engineer’s “my work” view grouped by project, stage, due date, and required review; not a default Kanban board.
7. Optional simple project milestones; defer predictive schedule/resource planning and hours/budget tracking.

## P3 — Site visit evidence into the project record

1. Prepare visit against a project and select project assets/areas.
2. Capture/upload photos, notes, nameplates and posted drawing evidence, preserving actual upload/processing/review state.
3. Associate evidence to a project asset, room/system, or unresolved location.
4. Compare observation against current project values and create a discrepancy/change proposal.
5. Human review before project record update; preserve original visit, raw evidence, and decision.
6. Migrate existing visit-owned equipment carefully without automatic tag-only deduplication.

## P4 — External package issue and transmittal (later)

1. Assemble an approved set of deliverables at a locked revision.
2. Record package purpose (permit, tender, issue-for-review, etc.), recipient(s), date/time, sender, and included file revisions.
3. Send directly or prepare a package for manual sending; capture delivery evidence/receipt and correction/reissue history.
4. Keep transmittal records immutable and link to project stage/deliverables.

## Deferred / only after a validated need

- Native Revit/BIM model editing or deep bidirectional synchronization.
- Complete document management or email replacement.
- Firm finance, time sheets, billing, resource utilization, CRM, and ERP.
- AI auto-extraction beyond reviewable, cited suggestions; no AI engineering approval.
- Automatic change impact claiming completeness.
- Fully configurable workflow designer before a simple pilot template is proven.
- Data-center-only architecture; data center may be a sample template rather than product boundary.

## First pilot cut recommendation

Ship only P0 plus a thin P1: import or curate a small equipment list, associate authoritative specs, lookup current values by room/system, propose/review a selection change, and show a manually confirmed list of related deliverables. Include enough project/workspace access control and audit to test with synthetic or redacted files. Do not add stage assignment, mobile expansion, AI extraction, or external transmittal to the first pilot build unless discovery proves they are necessary for first value.
