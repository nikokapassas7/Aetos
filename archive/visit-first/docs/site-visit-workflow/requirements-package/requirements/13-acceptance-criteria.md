# 12. Acceptance Criteria

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

> **Part of:** [Aetos Flow — Site visit workflow enhancement spec](../../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)

These are acceptance checks for future implementation. They do not imply the current app can pass them. Any file-format, status, device, or recovery detail that is still open must be agreed before the corresponding implementation check is finalized.

## 12.1 Feature Verification

| AC ID | Given | When | Then | Related requirement |
|---|---|---|---|---|
| AC-SVW-001 | A firm administrator is authenticated and authorized. | They establish the firm's workspace. | The workspace is created for that firm and is not visible to another firm. | FR1.1.1 |
| AC-SVW-002 | A firm workspace exists. | Its administrator adds or changes a member's access. | The membership/access change is saved and applies only to that firm. | FR1.1.2 |
| AC-SVW-003 | A caller is signed out or has no firm membership. | They request a protected customer record or file. | No customer data is returned or changed. | FR1.1.3; NFR-SEC-01 |
| AC-SVW-004 | A signed-in user belongs to Firm A, while a requested record belongs to Firm B. | The user attempts to read, change, list, export, or access its file. | The backend denies the operation without exposing Firm B's record details. | FR1.1.4; NFR-SEC-02 |
| AC-SVW-005 | An authorized engineer may prepare work for a firm project. | They create a site visit and assign themselves as lead. | The visit is associated with the project and has one lead engineer owner. | FR2.1.1 |
| AC-SVW-006 | A lead engineer is preparing a visit and has an existing equipment list. | They provide it using the supported input method. | The system associates the provided equipment information with the correct visit. | FR2.1.2 |
| AC-SVW-007 | An equipment list contains invalid or unaccepted rows/fields. | The engineer imports it. | The system identifies the rejected/incomplete information and does not silently discard it. | FR2.1.3 |
| AC-SVW-008 | A visit is incomplete or has required preparation still unresolved. | The lead engineer opens the visit/work queue. | The owner and outstanding preparation state are visible. | FR2.1.4 |
| AC-SVW-009 | The lead engineer has an authorized visit. | They capture a photo or note and identify a known equipment item/location, or cannot identify one. | The evidence is saved in that visit with the known association, or remains visibly unmatched/location-associated. | FR3.1.1; FR3.1.6 |
| AC-SVW-010 | The engineer's device has no internet connection. | They save a photo or note. | The app confirms device save and shows that the item has not yet been uploaded. | FR3.1.2; NFR-UX-01 |
| AC-SVW-011 | Evidence has been captured and is moving through the workflow. | Its transfer, processing, or review state changes. | The system distinguishes device-saved, queued, server-uploaded, processed, and reviewed states. | FR3.1.3 |
| AC-SVW-012 | An upload has not completed or the service has not confirmed storage. | The app displays the evidence status. | It does not show the item as successfully uploaded. | FR3.1.4; NFR-REL-01 |
| AC-SVW-013 | A record or suggestion is based on photo/note evidence. | The record is extracted, accepted, or changed. | The original evidence and its source/context remain available to the authorized engineer. | FR3.1.5 |
| AC-SVW-014 | Evidence cannot yet be confidently matched to an equipment item. | The evidence appears in visit review. | It remains unmatched or associated with location and is not silently attached to another item. | FR3.1.6 |
| AC-SVW-015 | A lead engineer opens a visit with collected evidence. | They review the evidence. | Each item is shown in its visit context and any known equipment/location association. | FR4.1.1 |
| AC-SVW-016 | A system suggestion is presented. | The engineer inspects it. | It is identified as unconfirmed and its supporting source evidence can be opened. | FR4.1.2 |
| AC-SVW-017 | A suggestion is pending engineer review. | The engineer accepts, changes, or rejects it. | The system applies only the engineer's explicit choice; no suggestion becomes an engineering conclusion silently. | FR4.1.3 |
| AC-SVW-018 | The engineer accepts or changes a suggestion. | The decision is saved. | The decision, acting engineer, and source evidence remain connected to the resulting information. | FR4.1.4 |
| AC-SVW-019 | An equipment item has no observation or a survey result is **Not Observed**. | The engineer reviews or saves the result. | The system does not mark the equipment missing unless a person explicitly confirms it is missing. | FR4.1.5 |
| AC-SVW-020 | A visit has reviewed information sufficient for its agreed outputs. | The lead engineer completes the equipment schedule and report. | Both deliverables are associated with that visit and the reviewed information used. | FR5.1.1 |
| AC-SVW-021 | A deliverable is being checked. | Its workflow state is shown. | **In Review** is distinguishable from **Published**, and the review state is not presented as official. | FR5.1.2 |
| AC-SVW-022 | A schedule or report is still under review or has unresolved review issues. | A publish action is attempted. | The system does not publish it as official until the lead engineer has explicitly reviewed and approved it. | FR5.1.3 |
| AC-SVW-023 | The lead engineer has approved and published the schedule and report. | An authorized user views the visit's deliverables. | The system identifies the published outputs as the official deliverables for that visit. | FR5.1.4 |
| AC-SVW-024 | A visit has ended and its schedule/report are completed. | Pilot measures are calculated. | The visit-end and completion times needed for elapsed-time measurement are available. | FR6.1.1; KPI-SVW-01 |
| AC-SVW-025 | A completed visit requires a return because required evidence was missing. | The follow-up is recorded for the pilot. | It is counted as an evidence-related follow-up, with its reason recorded. | FR6.1.2; KPI-SVW-02 |
| AC-SVW-026 | System suggestions and a completed report are used in a pilot. | The engineer decides on suggestions and reports confidence using the agreed method. | The pilot can calculate suggestions accepted without correction and record the confidence response without collecting unnecessary personal data. | FR6.1.3; KPI-SVW-03; KPI-SVW-04 |
| AC-SVW-027 | Evidence uploads are attempted and an evidence-loss report occurs. | The pilot measures reliability. | Upload success counts only service-confirmed storage; reported saved evidence that cannot be recovered is recorded as loss. | FR6.1.4; KPI-SVW-05; KPI-SVW-06 |

## 12.2 Test Scenarios

### Happy path scenarios

| # | Scenario | Expected result | Related requirements |
|---|---|---|---|
| 1 | Administrator sets up a firm and member; engineer prepares a visit and provides an equipment list. | Authorized firm workspace, membership, visit, lead, and equipment baseline are available. | FR1.1.1–FR2.1.4 |
| 2 | Engineer captures evidence offline, reconnects, uploads, reviews suggestions, completes records, and publishes. | Evidence states are truthful; engineer decisions are explicit; final deliverables are official and distinct from review work. | FR3.1.1–FR5.1.4 |
| 3 | Pilot observations are collected for a completed visit. | Measures can be calculated using the definitions and guardrails in this package. | FR6.1.1–FR6.1.4 |

### Error and edge-case scenarios

| # | Scenario | Expected result | Related requirements |
|---|---|---|---|
| 1 | Signed-out, wrong-firm, or insufficiently authorized user requests a record or file. | Backend denies access and does not leak record existence or content. | FR1.1.3–FR1.1.4; NFR-SEC-01; NFR-SEC-02 |
| 2 | Equipment import includes invalid rows/fields. | System reports the problem and keeps valid/invalid input disposition explicit; no silent data loss. | FR2.1.3 |
| 3 | Upload is interrupted or the service rejects it. | Evidence remains visibly not uploaded; recovery is available per the design decision. | FR3.1.2–FR3.1.4; NFR-REL-01 |
| 4 | Evidence has no known equipment match. | It remains unmatched/location-associated until the engineer resolves it. | FR3.1.6; FR4.1.1 |
| 5 | Suggestion is incorrect or item was not observed. | Engineer can reject/change the suggestion; **Not Observed** is not treated as missing. | FR4.1.2–FR4.1.5 |
| 6 | Deliverable is not approved or remains **In Review**. | It cannot appear as **Published** or official. | FR5.1.2–FR5.1.4 |
| 7 | A published deliverable needs correction. | Existing official content is not silently overwritten; apply the revision process chosen during design. | FR5.1.4; BR-SVW-014 |

