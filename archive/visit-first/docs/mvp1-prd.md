# Site Visit Software — MVP 1 Product Requirements Document

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [product-direction.md](product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

| Document field | Value |
|---|---|
| Status | Working draft |
| Version | 0.8 |
| Date | October 3, 2026 |
| Initial use case | Existing-condition mechanical equipment surveys |
| Product surface | Next.js web application and Expo / React Native field app, connected to a shared Convex backend |
| Paying customer | Mechanical engineering firm |
| Primary user | Mechanical Engineer / Site Assessor |

## 1. Product summary

Site Visit Software is a commercial subscription product for mechanical engineering firms. It helps engineers prepare for existing-condition equipment surveys, capture structured field evidence, reconcile observed conditions against existing equipment lists, and produce updated equipment records and draft table-based site-visit reports.

The main product is a Next.js web application for preparation, review, reporting, and firm administration. An Expo / React Native mobile app provides a focused capture workflow for engineers working on-site. Both clients use the same accounts, project data, and Convex backend services.

| Product surface | MVP responsibilities |
|---|---|
| Web application | Firm and project administration, equipment-list import, visit preparation, evidence review, reconciliation, and deliverable generation and export. Subscription administration belongs on the web; the initial billing mechanism remains an open decision. |
| React Native field app | Open prepared visits, find or add equipment, take and upload photographs, record voice and written notes, associate evidence with equipment and locations, check coverage, and view capture and upload status. |
| Shared backend | Authenticate users, enforce firm and project access, store records and media, run AI extraction and transcription, retain review history, and generate exports. |

The React Native field app is part of MVP 1. The initial iOS and Android release scope remains an open decision. Local capture and deferred upload are the recommended field-app design, with the exact offline guarantees and synchronization scope to be confirmed before implementation; see Section 10.

### Technical foundation

The first development scaffold is a TypeScript npm workspace containing `apps/web` for Next.js with the App Router and a root `convex` directory for the shared backend. It is web-only for now. A separate `apps/mobile` Expo / React Native client is a later build milestone for the on-site workflow. Both clients should eventually consume the same generated Convex API and data types while keeping their interfaces specific to desktop review and mobile field work.

The web app uses Tailwind CSS and shadcn/ui components owned by `apps/web`. The foundation includes repeatable formatting, type checking, linting, production build, and browser smoke-test commands. These checks validate the scaffold; customer authentication, firm isolation, survey behavior, and deliverables each need focused behavioral tests when built.

Convex provides the shared database and backend functions, with file storage still to be evaluated. Clerk is selected for development customer sign-in and is connected to the Convex development deployment. The product owner has created a development account and firm workspace; owner-managed invitations and member access are implemented in the development app. Production identity configuration and account recovery remain open. Signing into the Convex developer CLI only connects a developer to backend deployments and does not enable customer sign-in.

The development implementation stores the authenticated provider subject on each Convex membership and checks firm membership and roles inside backend functions. Development currently supports firm-scoped projects, visits, and validated equipment-list imports. Firm owners and administrators can use engineering workflow features across their firm; engineers can access only visits they lead. Evidence capture and storage are not yet enabled. Before external customer use, configure and review production identity, account recovery, and firm access. The later mobile client will use the same identity and access rules.

AI processing and export generation run on the backend when those features are implemented. Local capture persistence and upload recovery require separate mobile implementation and the acceptance criteria in Section 10.

### Foundation milestone versus MVP completion

The initial foundation milestone establishes a runnable web shell, Convex backend wiring and types, environment examples, development commands, and documented verification steps. It does not include a mobile shell. A live connection is verified only when a configured deployment is successfully exercised; a setup screen or sample data alone does not establish backend integration.

This scaffold is the starting point for implementing the MVP. Project and firm workflows, authentication and authorization, equipment import, capture and offline recovery, AI processing, review, billing where selected, and both deliverables each require their own implementation and verification. MVP completion requires the applicable functional requirements below and the complete engineer journey to work with real survey data on the supported platforms. A successful scaffold build does not demonstrate field reliability or product readiness.

## 2. Problem statement

Mechanical engineering site visits are documented through a fragmented combination of photographs, handwritten notes, spreadsheets, drawings, and personal memory. Engineers must manually connect each photograph and observation to the correct room, system, and piece of equipment—often after leaving the site.

This process is slow, inconsistent, and vulnerable to missing information. Existing equipment lists and drawings may be incomplete or outdated, photographs can lose their context, and gaps may not be discovered until the engineer is back at the office. This creates additional labour, reporting delays, unreliable site records, and potentially repeat visits.

The MVP will provide a web workspace supported by a React Native field app. Engineers will capture organized photographs, equipment nameplates, voice notes, and written observations through the field app while moving through the site. AI will help identify equipment, extract visible information, organize the collected evidence, and compare observations against an existing equipment list.

The engineer will review and approve the results before producing two primary deliverables: an updated equipment record and a structured, evidence-backed site-visit report.

## 3. MVP objectives

1. Give the engineer one workflow from site preparation through final deliverables.
2. Preserve the relationship between equipment, photographs, and observations.
3. Reduce manual transcription, photo sorting, and equipment-list reconciliation.
4. Help the engineer identify incomplete coverage before leaving the site and unresolved findings before finalizing the visit.
5. Produce an updated equipment schedule and an editable, table-based draft site-visit report with equal importance.
6. Validate the complete workflow across the web application and React Native field app using shared accounts and project data.

## 4. Primary persona

### Mechanical Engineer / Site Assessor

The MVP is designed for one engineer who independently prepares, conducts, reviews, and completes a site visit within a firm-owned workspace. Preparation and final review take place in the web application; on-site capture takes place in the React Native field app.

The paying customer is the mechanical engineering firm. Basic firm administration and individual member accounts support commercial use, while one engineer owns each visit in MVP 1. Detailed approval routing and simultaneous editing are deferred.

#### Responsibilities

- Create the project and visit.
- Import the existing equipment list.
- Capture equipment photographs, nameplates, and site conditions.
- Record equipment-specific and general observations.
- Review AI-extracted information and proposed matches.
- Reconcile observed equipment against existing records.
- Generate and export both final deliverables.

#### Goals

- Capture the required information on the first visit.
- Keep every photo and observation connected to its field context.
- Reduce manual data entry and post-visit organization.
- Identify changes and gaps in existing records.
- Produce accurate deliverables faster.

#### Pain points

- Photographs lose context after the visit.
- Notes are spread across paper, phone applications, and memory.
- Nameplate information must be manually transcribed.
- Existing equipment schedules are often incomplete or outdated.
- Reconciliation and reporting can take nearly as long as the field visit.
- Missing evidence may require follow-up or a repeat visit.

## 5. Product principles

1. **Engineer remains accountable.** AI proposes; the engineer confirms.
2. **Evidence stays traceable.** Extracted values and findings link back to their source photographs or observations.
3. **Uncertainty is visible.** The platform must not silently force low-confidence matches or values.
4. **Field capture stays fast.** The workflow should minimize typing and repeated navigation on-site.
5. **Existing workflows are respected.** CSV import and export allow adoption without requiring external system integrations.
6. **Both clients share one project record.** The web application and React Native field app use the same backend, identifiers, accounts, and access rules.
7. **Capture state is explicit.** The interface must distinguish evidence saved on the device, evidence awaiting upload, and evidence acknowledged by the server. Offline guarantees must be defined and tested rather than assumed from the choice of React Native.

## 6. High-level business epics

| Epic | Business outcome |
|---|---|
| E1. Prepare the site visit | The engineer creates a project and loads the available equipment information before arriving on-site. |
| E2. Capture site evidence | The engineer uses the React Native field app to capture photos and observations while retaining equipment and site context. |
| E3. Upload external photos | Photos taken with the phone's normal camera can enter the same processing and review workflow. |
| E4. Extract equipment information | AI reduces manual transcription by proposing tags, equipment details, and nameplate values. |
| E5. Organize the site record | Evidence is grouped by equipment and general site context. |
| E6. Reconcile observed conditions | Imported records and observed evidence are compared without overstating uncertain findings. |
| E7. Review and validate | The engineer corrects AI results and confirms the final site record. |
| E8. Generate deliverables | The engineer exports an updated equipment record and an organized, editable site-visit report table. |
| E9. Check field coverage | Before leaving, the engineer sees equipment without captured evidence, incomplete captures, and outstanding uploads. |

## 7. End-to-end MVP user journey

### Stage 1 — Create the project

**Engineer actions**

1. Sign in through the desktop web application.
2. Create a project.
3. Enter basic project and site information.
4. Create a site visit within the project.

**System response**

- Creates a draft visit.
- Displays the visit-preparation checklist.

**MVP outcome**

The engineer has a defined project container for the equipment list, field evidence, reconciliation, and deliverables.

### Stage 2 — Import the existing equipment list

**Engineer actions**

1. Upload an existing CSV file, or download the recommended CSV template.
2. Map source columns to the platform's standard fields.
3. Review detected validation issues.
4. Confirm the import.

**System response**

- Validates required fields.
- Previews the imported equipment.
- Preserves unmapped source columns for future export.
- Creates one equipment record per imported row.

**Recommended standard fields**

| Field | MVP status |
|---|---|
| Equipment Tag | Required |
| Equipment Type | Required |
| Building/Area | Recommended |
| Floor | Recommended |
| Room | Recommended |
| System | Optional |
| Manufacturer | Optional |
| Model Number | Optional |
| Serial Number | Optional |
| Capacity | Optional |
| Existing Condition | Optional |
| Existing Notes | Optional |

**MVP outcome**

The project has a searchable baseline equipment register against which field evidence can be reconciled.

### Stage 3 — Start the site visit

**Engineer actions**

1. Open the React Native field app and sign in using the same account as the web application.
2. Select the prepared visit within the firm's workspace.
3. Press **Start Site Visit**.
4. Review the connection indicator, visit readiness, upload status, and any capture limitations.

**System response**

- Loads the imported equipment list and visit context from the shared backend.
- Marks the visit as in progress.
- Shows whether the required visit information is available and which actions currently require connectivity, in accordance with the finalized offline scope in Section 10.

**MVP outcome**

The engineer enters a focused React Native capture workflow tied to the same project and visit used in the web application.

### Stage 4 — Capture equipment and observations

**Engineer actions**

1. Search for or select an existing equipment tag, or begin capturing newly discovered equipment.
2. Take one or more photographs of the equipment, nameplate, and relevant condition.
3. Record a voice note or enter a written note immediately after a photograph or at any other time.
4. Accept the current equipment association or change the observation to another equipment tag or **General Comment**.
5. Continue through the site.

**System response**

- Defaults new photos and observations to the currently selected equipment record.
- Allows the engineer to mark an observation as a general site comment.
- Tracks each captured item and uploads it independently, showing its capture and upload status. Local persistence and deferred upload follow the scope defined in Section 10.
- Transcribes uploaded voice notes during backend post-processing.
- Allows an association to be changed later.

**MVP outcome**

Photographs and observations retain their intended context without requiring the engineer to organize them manually after the visit.

### Stage 5 — Add photos taken outside the app

**Engineer actions**

1. When needed, take photographs with the phone's normal camera instead of the field app's guided capture.
2. Select one or more existing photographs from the photo library in the React Native field app, or upload files through the web application.
3. Attach them to the visit and select an equipment association if known.

**System response**

- Preserves available file metadata, including capture timestamp.
- Processes uploaded photos through the same extraction and matching workflow as guided capture.
- Retains explicit engineer-selected associations and proposes associations for unassigned photos based on visible tags and other evidence.
- Sends uncertain associations to **Unmatched Evidence**.

**MVP outcome**

Photos taken outside the app can enter the same visit record. Equipment association may require additional review. This path is a supplementary capture option, not a substitute for defining and implementing the field app's offline behavior.

### Before leaving — Check field coverage

**Engineer actions**

1. Open the coverage checklist in the React Native field app.
2. Review equipment without captured evidence, incomplete captures, and pending or failed uploads.
3. Collect additional evidence where possible and record access limitations or reasons for incomplete coverage.

**System response**

- Summarizes captured evidence against the prepared equipment list and the agreed capture checklist.
- Distinguishes evidence captured locally, where supported, from evidence successfully uploaded.
- Keeps equipment that could not be inspected visible as an open item.
- Does not require completed AI processing to show basic capture coverage.

**MVP outcome**

The engineer can address visible capture gaps while still on-site. Capture coverage does not establish that every photograph is readable or that the equipment record has been reviewed and confirmed.

### Stage 6 — Process and reconcile the visit

**Engineer actions**

1. End the field-capture portion of the visit after checking coverage.
2. Resolve outstanding uploads and initiate or wait for backend post-processing.
3. Return to the desktop web application when processing is complete.

**System response**

- Shows outstanding uploads and processing failures separately from successful processing. Ending field capture does not imply that all evidence is available on the server.
- Transcribes voice notes.
- Reads visible equipment tags and nameplates.
- Proposes extracted equipment fields.
- Matches photos and observations to imported equipment records.
- Groups general site comments separately.
- Assigns confidence and processing status to AI-generated results.
- Builds a draft reconciliation.

**Reconciliation states**

| State | Meaning |
|---|---|
| Confirmed | Evidence supports the existing equipment record without a material change. |
| Changed | The observed equipment exists, but one or more imported values appear outdated. |
| New | Evidence supports equipment that was not present in the imported list. |
| Not Observed | No accepted evidence has been associated with the imported equipment record. This does not prove the equipment is missing. |
| Missing — Engineer Confirmed | The engineer explicitly confirms that an imported asset is not present. AI cannot assign this state by itself. |
| Uncertain | Available evidence is insufficient or conflicting and requires review. |

**MVP outcome**

The engineer receives a structured draft rather than starting post-visit organization from raw files.

### Stage 7 — Review and validate

**Engineer actions**

1. Work through flagged matches, extracted values, transcriptions, and unmatched evidence.
2. Compare each proposal with its source photograph or note.
3. Correct values and associations where necessary.
4. Resolve or acknowledge uncertain items.
5. Confirm the reconciled equipment record.

**System response**

- Shows original values, proposed values, confidence, and source evidence together.
- Records engineer corrections.
- Prevents accidental silent acceptance of low-confidence findings.
- Shows remaining unresolved items before finalization.

**MVP outcome**

The engineer produces a reviewed site record with visible evidence and human-confirmed conclusions.

### Stage 8 — Generate and export deliverables

**Engineer actions**

1. Generate the updated equipment schedule.
2. Generate the draft table-based site-visit report.
3. Preview both deliverables.
4. Make final corrections if required.
5. Confirm and export.

**System response**

- Exports the reconciled equipment schedule as CSV.
- Preserves mapped and unmapped source columns where possible.
- Produces an editable table with one row for every surveyed asset.
- Populates each row with organized equipment data, accepted reconciliation results, observations, and linked photographs.
- Presents general site comments separately from asset-specific rows.
- Does not attempt to generate a complete client-ready narrative report in MVP 1.
- Keeps the visit editable unless the engineer deliberately marks it complete.

**MVP outcome**

The engineer leaves the workflow with two equally important outputs: an updated equipment record and an evidence-backed draft report table that can be edited and completed using the engineer's judgement and preferred company format.

## 8. Functional requirements

### FR-1 — Project and visit setup

- The engineer can create, edit, and reopen projects and visits in the web application within a firm-owned workspace.
- A project can contain at least one site visit.
- A visit has a visible status: Draft, In Progress, Processing, Ready for Review, or Complete.
- Capture and upload status are tracked separately from the visit's workflow status.

### FR-2 — CSV import and mapping

- The engineer can upload a CSV equipment list.
- The system provides a downloadable recommended CSV structure.
- The engineer can map source columns to standard fields.
- The system previews validation issues before import.
- Unmapped source columns are retained where technically practical.

### FR-3 — React Native field capture

- The engineer can sign in and start a prepared visit from the React Native field app on the initially supported mobile platforms.
- The engineer can search and select an equipment record.
- The engineer can begin capturing newly discovered equipment and retain its evidence together for later review.
- The engineer can take photographs through the device camera and attach multiple photos to one equipment record.
- Each item shows its applicable capture and upload state: Saving, Saved on Device / Pending Upload, Uploading, Uploaded, or Failed. Local-only states depend on the confirmed persistence scope in Section 10.
- Uploaded means the backend has acknowledged the item; a local save must never be presented as a successful upload.
- Failed uploads can be retried without creating duplicate evidence records.
- The app handles camera, microphone, and photo-library permissions with clear recovery guidance when access is unavailable.
- The local capture and synchronization requirements in Section 10 must be resolved before implementation; a native client alone does not establish offline support.

### FR-4 — Observations

- The engineer can record a voice note in the React Native field app after a photo or independently between photos.
- The engineer can create a written note during field capture or desktop review.
- A new note defaults to the currently selected equipment record.
- The engineer can instead classify it as a general site comment.
- The engineer can reassign the note after capture.
- Uploaded voice notes are transcribed during backend post-processing and remain linked to the original recording.

### FR-5 — External photo upload

- The engineer can select one or multiple photos from the device photo library in the React Native field app or upload existing files through the web application.
- External photos enter the same AI processing workflow as guided-capture photos.
- The system proposes matches and exposes uncertain photos for manual assignment.

### FR-6 — AI extraction and matching

- The system attempts to read visible equipment tags and relevant nameplate fields.
- The system proposes matches against imported equipment records.
- The system associates every proposal with confidence and source evidence.
- The system does not silently force a low-confidence match.
- Unmatched or ambiguous evidence appears in a dedicated review queue.

### FR-7 — Reconciliation and review

- The web application is the primary workspace for reconciliation and final review.
- The engineer can compare imported and proposed values.
- The engineer can accept, edit, or reject each proposed change.
- The system distinguishes Not Observed from Missing — Engineer Confirmed.
- The engineer can create a new equipment record from accepted evidence.
- The engineer can review and correct voice-note transcriptions.

### FR-8 — Equipment schedule export

- The engineer can export the reviewed equipment list as CSV from the web application.
- The export includes reconciliation status and accepted updates.
- The export retains additional original source columns where possible.

### FR-9 — Draft site-visit report table

- The engineer generates, previews, and exports the draft report through the web application.
- The system generates an editable, table-based draft from accepted project, equipment, observation, and evidence records.
- The output contains one row for every surveyed asset, not only assets with notable findings.
- Each row includes, at minimum, location, equipment tag, equipment type, reconciliation status, accepted observations, and linked photographs.
- An engineer recommendation or action field is included but is not autonomously authored by AI in MVP 1. It may contain engineer-entered content captured during or after the visit.
- General site comments are presented in a separate table or section.
- The engineer can preview the table before export.
- Every populated finding remains traceable to its supporting photographs and observations.
- The output is an organized starting point for the engineer, not a finished client-ready report.
- MVP 1 will avoid firm-specific branding and rigid formatting because no representative source report is currently available.
- Final editable file format remains an open decision.

### FR-10 — Firm workspace, project team, and shared access

- Projects, visits, equipment records, and evidence belong to a firm workspace.
- Each person has an individual account shared by the web and React Native applications.
- An Admin creates a project and assigns one Lead Engineer and zero or more Contributors. The project team collaborates on preliminary information before the site visit.
- Assigned Contributors and the Lead Engineer can add field evidence and notes. Contributors can organize evidence by visit-scoped room/group and optionally associate it to equipment.
- The Lead Engineer is accountable for review and publication. Admin authority alone does not grant technical approval.
- The backend enforces firm membership, project assignment, role, and action permissions for both clients, including photographs, recordings, and exports. Client-supplied role and firm identifiers are not trusted.
- Multi-stage configurable approval routing and simultaneous offline editing are not required for the baseline. A published visit is versioned and immutable; later corrections create a new revision.
- Subscription administration belongs in the web application. Whether initial subscriptions are managed manually or through self-service billing remains an open decision.

See [the baseline workflow](baseline-site-visit-workflow.md) for roles, states, capture, AI review, Excel exchange, and the published audit snapshot.

### FR-11 — Before-leaving coverage check

- The React Native field app shows expected equipment without captured evidence, incomplete capture checklist items, and pending or failed uploads.
- The engineer can record access limitations and reasons for incomplete coverage.
- Basic coverage checks use equipment associations and capture records without depending on completed AI processing.
- The capture checklist and any required photo types must be defined for the initial equipment categories.
- Locally captured evidence, where supported, remains distinguishable from uploaded, processed, and engineer-reviewed evidence.

## 9. AI and human-review rules

1. AI output is always a proposal until confirmed by the engineer.
2. Extracted values must link back to source evidence.
3. Confidence must be represented in a form useful to the engineer; an exact percentage is not automatically required.
4. Low-confidence matches must enter a review queue.
5. AI may assign **Not Observed**, but only the engineer can assign **Missing — Engineer Confirmed**.
6. The system must preserve the original image and voice recording after generating derived data.
7. Engineer corrections should be stored separately from raw AI output so the platform can later evaluate model performance.

## 10. Connectivity and synchronization approach

The web application requires connectivity for shared project data, final review, and export. The React Native app is the field-capture client. Its exact offline guarantees remain an open product decision; React Native does not provide durable local storage or synchronization automatically.

### Confirmed requirements

- Both clients display relevant connection, upload, and processing status.
- The shared backend runs AI extraction, transcription, reconciliation processing, and export generation on uploaded data.
- Each photograph, note, and recording has a unique identifier, visit identifier, capture timestamp, optional equipment association, processing state, and upload status.
- Newly discovered equipment uses stable identifiers so its evidence remains associated when uploaded.
- Upload retries must not create duplicate records, and only server acknowledgment establishes a successful upload.
- Failed or outstanding uploads remain visible; processing completion must not imply that all device-held evidence has reached the server.
- External-camera photos can be imported, but this does not preserve the full context of guided capture by itself.

### Recommended local-capture scope — to confirm before implementation

The proposed baseline is limited offline capture for a visit prepared and downloaded while online:

- Make the visit context and equipment list available on the device before entering areas without connectivity.
- Save captured photos, completed recordings, written notes, and equipment associations locally before presenting them as saved.
- Queue evidence for upload when connectivity returns, with distinct Saved on Device, Uploading, Uploaded, and Failed states.
- Preserve pending evidence across normal app restarts and interrupted uploads, and expose local-save failures such as insufficient device storage.
- Define safe behavior for sign-out, local cleanup, and reassignment of evidence that has already uploaded. Never silently discard pending evidence.
- Test recovery on supported physical devices, including connection loss, app interruption, denied permissions, and storage pressure.

The team must decide the initial mobile platforms, storage limits, queue recovery behavior, foreground versus background upload guarantees, and offline acceptance criteria before this proposed scope becomes an implementation commitment. Offline AI processing, full offline desktop operation, and concurrent editing across devices are not part of this proposal.

## 11. Non-goals for MVP 1

- Continuous video capture
- A separate mobile-browser guided-capture client in addition to the React Native field app
- Full desktop administration, CSV mapping, final reconciliation, and report editing within the field app
- Full offline desktop operation or on-device AI extraction and transcription
- Concurrent offline editing and conflict resolution across multiple engineers or devices
- Electrical, structural, architectural, fire-protection, or other disciplines
- Construction inspections and punch lists
- Commissioning and functional testing
- Automated code-compliance conclusions
- Advanced role hierarchies and approval routing beyond basic firm administration and member access
- Real-time collaborative editing
- BIM, Revit, CMMS, or ERP integrations
- Three-dimensional site mapping or digital twins
- Fully autonomous report approval
- Automated generation of a complete, client-ready narrative report

Deferred possibilities are listed in the [post-MVP backlog](post-mvp-backlog.md). Open decisions and release gates remain in this PRD and the build guide.

## 12. Draft success measures

Targets will be set after baseline interviews or pilot visits. MVP 1 should measure:

- Time from the end of a site visit to completed deliverables
- Percentage of captured photos correctly associated without manual reassignment
- Percentage of proposed equipment tags accepted without correction
- Percentage of proposed nameplate fields accepted without correction
- Number of unresolved or unmatched evidence items per visit
- Number of visits requiring follow-up because of missing evidence
- Successful upload rate for photos, notes, and recordings
- Number of failed local saves or lost evidence items during field trials
- Time and manual effort required to recover interrupted uploads
- Percentage of visits where the engineer completes the before-leaving coverage check
- Engineer completion rate from project creation through both exports
- Engineer-reported trust in the final equipment record and report

## 13. Open product decisions

1. What exact columns should appear in the default draft site-visit report table?
2. What editable export format should be used for the draft table: DOCX, XLSX, or another format?
3. Which nameplate fields should be extracted for each initial equipment category?
4. Should condition use a fixed rating scale, free text, or both?
5. What project and visit metadata are mandatory during setup?
6. How should equipment photographs be ordered and captioned in the report?
7. Is a simple email-and-password account sufficient for the first pilot?
8. Will the first React Native release support iOS, Android, or both, and which OS versions and devices will be tested?
9. What offline capture and synchronization guarantees from Section 10 are required for MVP 1, including local storage limits, interrupted uploads, and foreground versus background behavior?
10. Which capture checklist items and photo types are required for each initial equipment category?
11. Which users may start, end, or reopen field capture, and what happens when a lead is unavailable?
12. How should off-platform Excel edits be brought back into the working record, and how should conflicts be resolved?
13. Which room/group setup is most useful in the field, and can it be hierarchical?
14. What published-record retention and superseding policy should apply?
15. Will the first commercial release use manually managed subscriptions or self-service web billing, and what pricing unit will be tested?

### Open implementation decisions

- Which initial sign-in and account-recovery methods will be configured with Convex Auth, and what verification will establish compatibility with the installed Next.js version and later mobile client?
- Which web host, Convex deployment environments, and mobile build/distribution profiles will be used for development, pilot testing, and production?
- Which local storage and upload-queue implementation will satisfy the agreed offline scope in Section 10, including evidence recovery after interruption?
- What file size limits, retention rules, and media-access controls are required for originals and exported deliverables?
- Which extraction/transcription services and editable-report library will be selected after validating representative survey evidence and report samples?

## 14. Change log

| Version | Date | Summary |
|---|---|---|
| 1.0 | October 18, 2026 | Recorded Clerk development sign-in, the first owner-created firm workspace, and owner-managed team invitations/access. Production identity and recovery remain open; survey data is still not enabled. |
| 0.9 | October 5, 2026 | Recorded founder-confirmed admin-created project teams, lead and contributor assignments, shared draft preparation, room/group field capture, live evidence upload, AI-assisted consolidation and confidence, on-platform register review with Excel exchange, and lead-approved immutable published versions. |
| 0.8 | October 3, 2026 | Removed unused placeholder domain tables from the code scaffold; authentication and firm ownership will be defined together in the first customer-data slice. Clarified where deferred ideas and current risks are tracked. |
| 0.7 | September 27, 2026 | Recorded the web UI foundation (TypeScript, Tailwind CSS, shadcn/ui) and repeatable browser/CI checks. Clarified that feature-specific behavior and security tests accompany later implementation slices. |
| 0.6 | September 27, 2026 | Selected Convex Auth as the planned customer sign-in approach, with its beta and Next.js integration tradeoff explicit. Deferred auth implementation to its own milestone, distinguished developer CLI login from customer authentication, and required stable user-ID ownership before customer-data functions. |
| 0.5 | September 27, 2026 | Clarified that the current implementation scaffold is web-only with Next.js and Convex; the Expo / React Native field app remains part of the full product and will be added in a later milestone. Recorded Clerk web SDK as provisional and unconfigured. |
| 0.4 | September 27, 2026 | Selected Next.js, Expo / React Native, and Convex as the shared TypeScript foundation; documented workspace boundaries and open implementation decisions. Distinguished the foundation scaffold and its verification from MVP feature completion and field readiness. |
| 0.3 | September 22, 2026 | Defined the commercial product as a web application plus a React Native field app using a shared backend; updated the field journey, platform responsibilities, firm access, coverage checks, and non-goals. Replaced the mobile-web connectivity assumption with explicit requirements and a proposed local-capture scope awaiting confirmation. |
| 0.2 | September 22, 2026 | Defined the MVP 1 report as an editable table with one row per surveyed asset; deferred complete client-ready report generation to post-MVP. |
| 0.1 | September 22, 2026 | Initial formal MVP 1 PRD incorporating agreed problem, persona, scope, capture paths, CSV workflow, AI review rules, connectivity decision, and end-to-end journey. |
