# Baseline site-visit workflow

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [product-direction.md](product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

**Status:** Product direction confirmed by the founder on October 5, 2026. Detailed field lists, report format, offline guarantees, and invitation method remain to be validated with pilot engineers.

This document captures the baseline workflow for one mechanical-engineering site visit. It is a product definition, not a claim that the current sample screen implements the workflow. The existing app is still a web-only preview with sample data.

## People and responsibilities

### Firm admin

- Starts a project and provides the initial project/site information.
- Selects one lead engineer and any number of project contributors.
- Manages firm membership and project access.
- Can help prepare administrative project information.
- Does not approve technical findings solely by virtue of being an admin.

### Lead engineer

- Is accountable for the engineering work and quality of the deliverable.
- Can also contribute to preparation and field capture.
- Reviews AI-organized evidence and proposed data, resolves uncertain cases, edits the working spreadsheet, and approves the final report.
- Publishes the approved version, which becomes the official version for that visit.

### Contributor

- Can work on a project after being assigned to it.
- Before the visit, helps add and format preliminary information.
- During the visit, can take photos, assign them to a room/group or equipment item, and add written or verbal notes.
- Can see the shared project work needed to contribute.
- Cannot approve/publish the final engineering record or manage firm membership by default.

Assignments determine which project information a person can access. The backend must enforce these rules; hiding controls in the interface is not permission enforcement. A lead may also be a contributor on the same project.

## End-to-end workflow and states

### 1. Project setup — `Draft`

An admin creates a project, chooses one lead engineer, and assigns zero or more contributors. The initial project space can be shared by its assigned team. The team adds and formats the preliminary information needed to plan the visit. The exact fields and any equipment spreadsheet are still to be chosen.

People can make corrections during preparation. The app records who changed important information and when. The project remains a draft until the team is ready to go to site.

### 2. Start the site visit — `In progress`

An authorized assigned team member starts the visit. Starting the visit records who started it and when. Contributors assigned to the project can participate in capture without requiring one person to own every photo.

The first release should make the visit context clear before capture: project, site, visit date, rooms/groups, and any available equipment list. Field names are a later decision.

### 3. Capture and upload — visit remains `In progress`

Contributors can:

- Take one or more photos.
- Assign evidence to a room/group and, when known, an equipment item.
- Add written or verbal notes to a room/group or equipment item.
- Correct a grouping or association when more context becomes available.

Each photo and note retains its author, capture time, visit, room/group, optional equipment association, original media, and upload state. Live upload can begin during the visit. The app must show whether an item is saved on the device, uploading, uploaded, or failed; local capture must never be described as a completed upload.

AI can run during upload when available, but its output is provisional. For example, it may read an equipment tag, transcribe a note, suggest that several photos belong together, or suggest an equipment association. It must preserve the source and show uncertainty. A wrong or uncertain grouping must remain fixable by a person.

### 4. Close field capture — `Processing`

An authorized team member ends field capture. Ending capture means the team is finished adding new field evidence for now; it does not mean the record is reviewed or complete. The system checks that uploads are acknowledged and processes pending evidence. Failures and unresolved uploads remain visible and retryable.

If late evidence must be added after capture closes, an authorized person reopens capture or adds a clearly recorded late item. Do not silently change the evidence underlying an already published version.

### 5. Consolidate into a reviewable working register — `Ready for review`

The platform groups evidence by room/group and proposed equipment item, transcribes visible tags where possible, transcribes verbal notes where enabled, and prepares a spreadsheet-like register inside the web app. Users can review and edit this working copy on platform. They can export a working Excel file to continue off platform and later bring corrections back in through a defined import/update step.

For each grouping, match, extracted value, and material assumption, show:

- The AI proposal and its confidence or uncertainty level.
- The photos, text, or audio that support it.
- Which values were manually entered or changed.
- Whether it is accepted, edited, rejected, unresolved, or awaiting review.

An AI confidence rating is a signal for prioritizing human review; it is not proof of correctness. Do not collapse several independent uncertainties into one misleading score. Unreadable information stays blank/unknown rather than being guessed. An engineer decides technical conclusions.

The reviewer can correct groupings, room labels, item associations, transcription, and preliminary fields. Keep raw evidence and machine proposals alongside human edits so the working record remains traceable.

### 6. Lead engineer review — `In review`

When the working register and report draft are ready, the lead engineer performs the technical review. They can edit the on-platform record, review unresolved items and evidence, accept or reject proposals, and decide whether the result is adequate to publish.

If more work is needed, the lead returns the visit to `Ready for review` with outstanding items. Approval is an explicit action by the assigned lead (or a separately agreed, authorized delegate), not an automatic status transition and not an AI action.

### 7. Approve and publish — `Published`

On approval, create a versioned published snapshot containing the approved register, report data, evidence references, decisions, and supporting provenance. Record who approved it and when. The published copy is read-only and remains available for audit and future reference.

Subsequent corrections create a new draft/revision linked to the prior published version. Re-publishing creates a new version; it never overwrites the old published snapshot. The product should clearly identify the current published version and its history.

Excel export can happen before or after publication according to the firm's chosen process. A working export is marked as a draft. A published export is identified with its published version and date. Editing a downloaded copy does not change the platform's source of truth; a later import must be reviewed and saved as a new revision.

## Baseline status model

| State | Meaning | Typical next action |
|---|---|---|
| Draft | Project/visit preparation; field capture has not started | Prepare information and team |
| In progress | Field capture is open; contributors may add evidence | Capture and upload evidence |
| Processing | Capture has been closed for consolidation, or processing is running | Resolve upload/processing failures |
| Ready for review | Working register/report is available for human review | Review and correct |
| In review | Lead engineer is performing final review | Approve/publish or return for changes |
| Published | Approved immutable version exists | View/export; create a new revision for corrections |

Status belongs to a visit. Project-level status can be summarized from its visits later; it should not replace the history of individual visits. Capture/upload, AI processing, review, and publication states are separate dimensions and should not be compressed into one status field.

## Data model implications

The database should keep these concepts distinct:

- **Firm membership:** a user belongs to a firm with an Admin, Lead Engineer, or Contributor role.
- **Project:** belongs to one firm, created by an admin, with one assigned lead and many assigned contributors.
- **Visit:** belongs to one project; has its own status, assigned team, timestamps, and revisions.
- **Room/group:** a visit-scoped organizing label. Preserve its identity and history when renamed or merged.
- **Evidence:** original photo/audio/file plus author, capture time, upload state, visit and optional room/equipment association.
- **Observation/transcript:** written or transcribed content with source evidence and author/source information.
- **AI processing result:** versioned run and separate proposed groupings, matches, extracted fields, confidence, and reasons; retrying a job cannot overwrite a human decision.
- **Working register:** editable review data with original/imported values distinguished from AI proposals and accepted human values.
- **Review decision:** reviewer, decision, item/version, timestamp, and optional reason.
- **Published snapshot:** immutable version of approved deliverable data and its provenance, plus approver and approval time.
- **Export:** format, draft/published version identity, creator, time, and the source revision exported.
- **Audit event:** important membership, assignment, state-transition, review, and publication actions.

Firm and project IDs must be checked server-side on every data, media, and export operation. User and role values come from authenticated server context and firm membership, not from client-submitted fields. This repository does not yet implement customer sign-in or these records; add them together with authorization and tests proving firm isolation.

## Decisions intentionally left open

These details need pilot examples or a later product decision; they should not block agreeing on this overall workflow:

1. Preliminary project, room, equipment, spreadsheet, and report fields.
2. How rooms are created in the field (preloaded floor plan, manual list, or quick add) and whether room labels can be hierarchical.
3. Whether contributors can see all project participants and edit each other's draft metadata, or only their own contributions.
4. Exact rule for who may start/end capture and reopen a visit after capture closes.
5. Initial device platform and offline guarantees. Uploading live requires connectivity; queued local capture requires durable mobile storage and recovery behavior.
6. Which AI tasks run live during capture versus after capture closes; how confidence is calibrated and presented.
7. Excel import/update behavior for off-platform edits and conflict handling.
8. Whether a firm may appoint a second approving engineer or delegate during the first release.
9. Whether revisions require a reason and whether superseded published copies are retained forever or according to a firm retention policy.

The **single assigned lead approves publication** in this baseline, while the data model should allow the approver to be an authorized assigned engineer so a future two-person approval rule does not require rewriting evidence history. Do not add a configurable workflow engine for the first release; explicit states, role/assignment checks, and audit history are sufficient until actual firms demonstrate more complex handoffs.

## Future direction

This workflow is the narrow foundation for a broader engineering-firm portfolio platform. Keep project, document, and visit ownership firm-scoped so the product can later support portfolio views, general project documents, activity history, and richer project management. Do not build a general document-management or enterprise portfolio suite before the site-visit flow is reliable and validated.
