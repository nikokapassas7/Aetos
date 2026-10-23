# 4. Functional Specifications

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

> **Part of:** [Aetos Flow — Site visit workflow enhancement spec](../../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)

The specifications describe the workflow-level sequence, inputs/outputs, preconditions, and failure cases. They do not prescribe detailed screen layouts or technology choices.

### FS1 — Firm setup and protected access

**Implements:** FR1.1.1–FR1.1.4

**Trigger:** A firm administrator starts using Aetos Flow or a member attempts to open firm work.

**Preconditions:** Customer authentication, firm membership, and backend authorization are implemented and verified before any customer data is shown.

**Process flow:**

1. The firm administrator establishes a firm workspace through the selected sign-in/setup flow.
2. The administrator adds or manages member accounts and access.
3. A member signs in and selects or enters the firm workspace they are authorized to use.
4. The backend verifies identity, membership, and permission for each protected data operation.
5. The system allows only authorized actions and returns no firm data when authorization fails.

**Outputs:** Firm workspace and member access records; authorized or denied data operations.

**Error conditions:** Unknown identity, expired/invalid sign-in, missing firm membership, or insufficient permission must result in a safe denial without exposing customer records.

**Open:** Authentication and invitation provider, account recovery, and detailed role matrix.

### FS2 — Prepare a site visit

**Implements:** FR2.1.1–FR2.1.4

**Trigger:** An authorized engineer prepares a survey for a firm project.

**Preconditions:** The engineer is authenticated and authorized for the firm's project.

**Process flow:**

1. The engineer creates or opens the project and starts a visit.
2. The system records the lead engineer as the visit owner.
3. The engineer supplies the existing equipment information.
4. The system validates provided information and clearly identifies incomplete or rejected rows/fields.
5. The engineer resolves issues or leaves them visible as outstanding before proceeding.

**Outputs:** A visit associated with the project, a lead owner, and an equipment baseline or visible import issues.

**Error conditions:** Invalid data must not be silently discarded; unauthorized access must be denied; incomplete required information must be visible.

**Open:** Equipment fields, formats, validation rules, and preparation status names.

### FS3 — Capture evidence offline and upload later

**Implements:** FR3.1.1–FR3.1.6

**Trigger:** The lead engineer records a site observation with a photo or note.

**Preconditions:** The lead engineer has access to the assigned visit. The field app and storage design must be selected before implementation.

**Process flow:**

1. The engineer captures a photo or note and associates it with the visit and, when known, equipment or location.
2. The field app saves the evidence on the device and shows that it is saved locally.
3. If the service is unavailable, the app keeps the item queued and does not report it as uploaded.
4. When connectivity returns, the app transfers the queued evidence and receives confirmation from the service.
5. The system updates the evidence state to uploaded and later processed/reviewed as applicable.
6. If an item cannot be associated confidently, the system keeps it visibly unmatched or location-associated for engineer resolution.

**Outputs:** Evidence with visit/context, source information, and an accurate lifecycle state.

**Error conditions:** Failed or interrupted transfer remains distinguishable from success; the item is not silently dropped or represented as uploaded.

**Open:** Local durability guarantees, app-closure/device-loss behavior, retry/resume, duplicate detection, storage provider, and retention.

### FS4 — Review evidence and suggestions

**Implements:** FR4.1.1–FR4.1.5

**Trigger:** The engineer opens collected evidence or an available system suggestion.

**Preconditions:** The evidence belongs to the engineer's authorized firm/visit. Any suggestion is traceable to source evidence.

**Process flow:**

1. The engineer reviews evidence grouped by visit and its known location/equipment context.
2. The system identifies uploaded/processed evidence and presents any system suggestion as unconfirmed.
3. The engineer inspects the supporting evidence and accepts, changes, or rejects the suggestion.
4. The system records the engineer's decision and preserves evidence/source attribution.
5. The engineer records **Not Observed** or confirms an item missing; the system does not convert one state into the other.

**Outputs:** Engineer-reviewed information with preserved source evidence and decision history.

**Error conditions:** Missing source evidence or an unprocessed/failed upload must be shown clearly; the system must not promote an unreviewed suggestion or infer missing equipment.

**Open:** Suggestion timing, fields, confidence/uncertainty presentation, and processing failures.

### FS5 — Complete, review, and publish deliverables

**Implements:** FR5.1.1–FR5.1.4

**Trigger:** The engineer has collected and reviewed visit evidence and is preparing final outputs.

**Preconditions:** Visit information and evidence required by the agreed schedule/report are available or explicitly resolved by the engineer.

**Process flow:**

1. The engineer completes the equipment schedule and site-visit report.
2. The work enters or is shown as **In Review**, separate from any official output.
3. The lead engineer checks the schedule and report, resolves identified issues, and approves the deliverables.
4. The engineer publishes the approved outputs.
5. The system identifies those outputs as **Published** and official for the visit.

**Outputs:** Completed schedule and report in an identifiable official published state.

**Error conditions:** The system must not publish while the engineer has not approved; work still under review must not appear as an official published deliverable.

**Open:** Required content/export format, exact states/transitions, possible second approval, and post-publication correction/version handling.
