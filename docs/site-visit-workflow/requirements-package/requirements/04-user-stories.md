# Detailed user stories and acceptance criteria

These stories describe desired user outcomes, not shipped behavior. P0 is the initial product slice; P1–P4 depend on validation and sequencing in the implementation package.

## P0 — Current project equipment/spec record

### US-001 — Create project equipment
**As a** project engineer, **I need** an equipment record owned by a project and located in a room/system, **so that** it exists independently of any single site visit.

**Acceptance criteria**
- A project member with edit access can create an equipment record with project, discipline, tag (optional until assigned), equipment type/description, and room/system/location.
- The record has a stable identifier and creation actor/time.
- A project-scoped read returns only records visible to an authorized member of that firm/project.
- A user can save an incomplete record as incomplete; the UI clearly shows missing fields instead of inventing values.

### US-002 — Import an existing schedule
**As a** project engineer, **I need** to import the current equipment schedule while preserving its original rows and columns, **so that** I can bootstrap a useful register without retyping everything.

**Acceptance criteria**
- A user can preview the file and map source columns to project fields before committing.
- Raw source file metadata, row number, original headers/values, importer, and import time are retained.
- Required-field errors and duplicate/ambiguous candidate matches are shown before records are merged.
- The user can import as new records, link rows to existing records, or leave an ambiguous row unresolved.
- Import failure does not leave a partly promoted register without a clear recovery path; completed/failed rows are reported.

### US-003 — Add source documents and values
**As a** project engineer, **I need** to associate key specification values with a source document and source location, **so that** another engineer can verify the value without repeating my search.

**Acceptance criteria**
- A value includes name, value, unit where applicable, source document, source revision/date, and source location/page/row when available.
- The system distinguishes value source from the person who entered or confirmed it.
- A value without a source can be saved only as clearly marked unverified/draft; it cannot display as approved/current.
- Source attachment/link access is checked against firm/project permissions.

### US-004 — Find current values by room/system
**As an** engineer designing in Revit/CAD, **I need** to find the current selected equipment and key values for a room/system quickly, **so that** I can use the right information while designing.

**Acceptance criteria**
- Authorized users can search by project, room, system, equipment tag, type/model, and key text fields.
- Search results identify current/approved, pending, superseded, or unverified state and show the responsible source/revision without opening multiple screens.
- A result can be opened to inspect its full source and decision history.
- Empty search, no results, loading, and access-denied states are distinct and understandable.
- The interface can remain open as a compact lookup companion; the user does not have to navigate into a site visit to see project data.

### US-005 — View equipment on the project
**As a** project engineer, **I need** a project-wide equipment view grouped by room/system, **so that** I can understand what selections apply in a space without switching among visit schedules.

**Acceptance criteria**
- The project view can group/filter records by building/area, room, system, discipline, and status.
- The list indicates records missing source, review, room/system, or required values.
- Selecting an equipment row opens the detail record and its sources/history.
- The first implementation may use a structured list/table; drawing overlay is not required for acceptance.

### US-006 — See change history
**As an** engineer or reviewer, **I need** to see prior and current values with actor, time, reason, source, and approval state, **so that** I can tell why the selected equipment changed.

**Acceptance criteria**
- Every accepted change preserves the prior approved value, new value, source, actor, timestamp, reviewer, and reason.
- Prior versions are read-only and marked superseded; users can distinguish a pending proposal from current approved value.
- The history is ordered and inspectable without overwriting earlier values.

### US-007 — Protect the project record
**As a** firm administrator, **I need** project equipment and source files to be available only to authorized firm/project members, **so that** client engineering information remains isolated.

**Acceptance criteria**
- Every query, mutation, and file access checks authenticated identity and firm/project membership server-side.
- Unauthorized and cross-firm access attempts return no protected data.
- Role permissions for view/edit/review are explicit and applied consistently.
- The audit record includes actor, action, target, and time for material project-record changes.

## P1 — Change control and deliverable impact

### US-008 — Propose selection change
**As an** engineer, **I need** to propose a new equipment selection or value with a reason and supporting source, **so that** the team can review a change without losing the approved baseline.

**Acceptance criteria**
- Proposal captures field(s), before/after values, unit, reason, source/revision, proposer, and timestamp.
- Current approved value remains active while proposal is pending.
- A proposal can be edited, withdrawn, or superseded only through an auditable action.

### US-009 — Review proposal
**As a** technical reviewer, **I need** to approve, edit, reject, or return a change for clarification, **so that** only reviewed decisions become current.

**Acceptance criteria**
- Reviewer sees proposed and current values, units, source, revision, reason, and linked context.
- Only a permitted reviewer can record an approval decision.
- Approval promotes the proposal to current and marks the previous current value superseded; rejection/return leaves current unchanged.
- Each decision records reviewer, time, comments, and resulting revision.

### US-010 — Identify potentially affected deliverables
**As a** project manager, **I need** to see deliverables linked to changed equipment/spec data, **so that** owners can check whether their design outputs need updating.

**Acceptance criteria**
- Change impact results are labeled potential, not guaranteed complete.
- Each affected deliverable has an assigned owner or an explicit unassigned state.
- An owner records updated, not affected, or needs clarification with comment/time.
- A project cannot claim a change is fully resolved until required impact dispositions are complete or explicitly waived by an authorized reviewer.

### US-011 — Review project changes
**As an** engineer, **I need** a project change timeline filtered by equipment, room/system, discipline, status, and date, **so that** I can find recent decisions relevant to my design work.

**Acceptance criteria**
- Timeline entries link to current value, prior value, source, reviewer decision, and related deliverables.
- Pending changes are distinct from accepted/superseded history.
- Filters do not reveal records outside the user's authorized project scope.

### US-012 — Confirm freshness
**As an** engineer, **I need** to see when a source was last checked and whether a newer source is known, **so that** I do not mistake an old curated value for a synchronized live value.

**Acceptance criteria**
- The system shows source revision/date and last verified date where available.
- Manual/linked sources are not described as synchronized.
- If a newer source is uploaded/imported, the system flags affected values for review without silently replacing them.

## P2 — Engineering stage and deliverable coordination

### US-013 — Configure a project stage template
**As a** project manager, **I need** editable stage and deliverable templates, **so that** the project can follow the firm's process without assuming one universal MEP sequence.

**Acceptance criteria**
- A template contains ordered stages and deliverable definitions with discipline and optional review requirements.
- An authorized user can edit a project instance without altering the historical template or other projects.
- Stage names/sequence can vary; the system does not force architecture-only phase labels.

### US-014 — Assign a design deliverable
**As a** project manager, **I need** to assign an engineer, reviewer, due date, and required inputs to a deliverable, **so that** work has clear ownership and context.

**Acceptance criteria**
- Deliverable has project, stage, discipline, type/name, owner, reviewer, due date, state, and links to applicable systems/rooms/equipment.
- Assignees can view their assigned work and its linked project information.
- Reassignment preserves previous owner, actor, and date in history.

### US-015 — Work from engineering context
**As a** junior engineer, **I need** my assigned work grouped by project, stage, system/room, and deliverable, **so that** I can see the design output and inputs expected of me.

**Acceptance criteria**
- “My work” can be grouped by project/stage/due date/status and filtered by discipline.
- Each work item links to current relevant equipment/spec records and source documents.
- The primary organization is a structured stage/deliverable view or list; Kanban is not required for the MVP.

### US-016 — Submit deliverable for review
**As an** engineer, **I need** to mark a deliverable ready and provide its output/revision and completion evidence, **so that** a reviewer can evaluate the actual design output.

**Acceptance criteria**
- Submission identifies the output/document revision and completion checklist answers.
- Reviewer can accept, return with comments, or request clarification.
- Review state and comments are versioned; an accepted output remains distinguishable from a later revision.

### US-017 — See stage readiness
**As a** project manager, **I need** a stage view of deliverables, owners, review states, blockers, and dates, **so that** I can coordinate the next milestone.

**Acceptance criteria**
- The view distinguishes not started, in progress, submitted, in review, accepted, blocked, and overdue states (final vocabulary to be configurable).
- Readiness summary shows incomplete required deliverables and unresolved reviews/impacts.
- A PM can see dates and ownership without opening every deliverable.

### US-018 — Record a blocker or dependency
**As an** engineer, **I need** to link a blocker/dependency to another deliverable or required project input, **so that** sequencing and handoffs are visible.

**Acceptance criteria**
- A dependency has source/target, reason, owner, status, and creation history.
- Circular dependencies are prevented or clearly surfaced.
- A blocked deliverable identifies the unresolved dependency and does not appear ready.

## P3 — Site visit reconciliation

### US-019 — Prepare a project visit
**As a** field engineer, **I need** a visit linked to project assets and planned locations, **so that** observations can be compared with the design record.

**Acceptance criteria**
- Visit is created under a project and can select equipment, rooms, systems, or unresolved locations.
- Existing equipment list imports remain available as source material, not a duplicate authoritative project register.
- Visit lead and access scope are explicit.

### US-020 — Capture and associate evidence
**As a** field engineer, **I need** to upload photos/notes/nameplates and associate them with an asset/location, **so that** observed conditions retain context.

**Acceptance criteria**
- Evidence state distinguishes local/device saved, queued, uploaded, processed, and reviewed as applicable to the implemented client.
- Evidence retains uploader, time, source filename/type, storage reference, and association history.
- Unresolved association remains visibly unresolved; the system does not guess a definitive asset match.

### US-021 — Submit discrepancy for review
**As a** field engineer, **I need** to compare a field observation with the approved project value and submit a discrepancy, **so that** the project record can be corrected through review.

**Acceptance criteria**
- Discrepancy links raw evidence, current value, observed value, location, and visit.
- New value is proposed, not automatically approved.
- A reviewer accepts/edits/rejects and the resulting project value maintains both field evidence and decision history.
- “Not Observed” is distinct from “Missing”; only a human can confirm missing equipment.

## P4 — Package issue/transmittal

### US-022 — Assemble controlled issue package
**As a** project manager, **I need** to select approved deliverables at explicit revisions for a permit/tender issue, **so that** the issued set is controlled and reproducible.

**Acceptance criteria**
- Package has purpose, included deliverable/file IDs and revisions, approval status, sender, and creation time.
- Package cannot include a draft item unless an authorized override is explicitly recorded.
- Reissues create a new issue event and preserve prior package contents.

### US-023 — Record external delivery
**As a** project manager, **I need** to record recipients, delivery method, sent time, and receipt/status, **so that** the project history shows what was issued and when.

**Acceptance criteria**
- Delivery log captures recipient, method, time, sender, package revision, evidence/receipt, and follow-up status.
- Manual sending can be logged before any email/portal integration exists.
- Changes/corrections create an auditable reissue rather than editing the original delivery record.
