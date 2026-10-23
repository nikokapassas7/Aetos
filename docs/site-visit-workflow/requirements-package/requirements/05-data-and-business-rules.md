# Data and business rules

## Core product concepts

- **Project:** Firm-owned work container with authorized members, editable workflow template, and project-level settings.
- **Location:** Building/area, floor, room, or other firm-defined location path. Support incomplete/unresolved values.
- **System:** MEP system/grouping such as chilled water, air handling, power distribution, or other firm-defined system.
- **Equipment:** Durable project asset independent of site visit, with stable identifier, tag, description/type, discipline, location/system, and lifecycle state.
- **Specification value:** Named typed value, unit, current/proposed/superseded state, source, revision, verification, and change history.
- **Source:** Original file/link/evidence/import row with origin, revision/date, uploader/author if known, page/region/row reference, and access policy.
- **Selection change:** Proposed/current/superseded value transition with reason, proposer, reviewer, source, timestamp, and impact dispositions.
- **Design stage/deliverable:** Configurable project output instance with discipline, owner, reviewer, dates, status, output revision, required inputs, and linked engineering context.
- **Visit/evidence:** Supporting field session and raw observations linked to project equipment/location; source evidence is immutable and reviewable.
- **Issue/transmittal:** Deferred record of approved deliverable revisions, purpose, recipients, delivery event, and receipt.

## Business rules

1. Project equipment is canonical; visit records may reference equipment but may not become the only owner of persistent design selections.
2. A value marked current/approved must have a designated source and a recorded human approval decision. If source is missing or unverified, its state must say so.
3. New imports, sources, AI extractions, or site observations cannot silently overwrite the current approved value.
4. Each material value change stores before/after values, unit, source/revision, actor, timestamp, reason, and approval decision. Previous values remain available as read-only history.
5. A newly uploaded source may flag records for review; it does not become authoritative until reviewed.
6. Impact analysis is potentially incomplete. Users must confirm whether linked deliverables are affected and record a disposition.
7. Deliverable readiness must account for required output, input, reviewer, and unresolved impact gates as configured by the project.
8. Project template edits affect only the project/template version being changed; they do not rewrite existing completed deliverables.
9. All records/files are firm-scoped and project-authorized on the server. Client-side filtering is not an access control.
10. Evidence states reflect actual system transitions. Device save does not equal successful server upload.
11. “Not Observed” does not imply missing; a human must explicitly confirm missing equipment.
12. A transmittal, when added, records the exact file revisions issued and is append-only; a reissue does not mutate the prior issue history.
13. Any AI assistance must cite source evidence and remain a suggestion until human review.

## Required audit attributes

For creation and material change events: firm/project scope, record type and ID, actor, action, timestamp, prior/new revision, source references, reason/comment, and resulting approval/status. Define retention and export policy in design after customer expectations are known.
