# 6. User Journeys

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

> **Part of:** [Aetos Flow — Site visit workflow enhancement spec](../../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)

These journeys describe future user actions and outcomes. They are not screen designs and are not supported by the current sample application yet.

## 6.1 Lead engineer journeys

### Journey UJ-SVW-01 — Prepare, capture, review, and publish a site visit

- **Persona:** Lead mechanical engineer / site assessor
- **Goal:** Produce an accurate equipment schedule and site-visit report with the supporting evidence available and reviewable.
- **Trigger:** A firm has scheduled a mechanical equipment survey.

**Steps:**

1. The engineer signs in and opens the correct firm and project.
2. The engineer creates a visit and becomes its single lead owner.
3. The engineer imports or provides the available equipment information and resolves any identified import issues.
4. At the site, the engineer takes photos and notes and associates them with equipment or location where known.
5. If offline, the field app saves evidence on the device and shows that it has not yet reached the service.
6. When connectivity is available, the app uploads queued evidence and shows server-confirmed status; failed or pending items remain visible.
7. The engineer checks evidence coverage and resolves or records gaps. **Not Observed** is not automatically treated as missing equipment.
8. In the web app, the engineer reviews evidence and system suggestions, then accepts, changes, or rejects each suggestion.
9. The engineer completes the schedule and report, checks the work in **In Review**, and corrects issues.
10. The engineer approves and publishes the official schedule and report.

- **Outcome:** The visit has identifiable published deliverables, with evidence and engineer decisions traceable to their source.
- **Related FRs:** FR2.1.1–FR2.1.4, FR3.1.1–FR3.1.6, FR4.1.1–FR4.1.5, FR5.1.1–FR5.1.4, FR6.1.1–FR6.1.4.

**Alternate paths:**

- If equipment information is invalid, the system identifies what needs correction and does not silently discard it.
- If evidence cannot be uploaded, the engineer sees that it remains local, queued, or failed; the user is not told it is uploaded.
- If evidence cannot be matched confidently, it remains unmatched or location-associated until an engineer resolves it.
- If a suggestion is wrong, the engineer changes or rejects it; the original evidence remains available.
- If the deliverable is not ready, it remains under review and is not represented as published.

**Open details:** Platform, import format, offline failure/recovery behavior, suggestion timing/uncertainty, schedule/report contents, export format, exact status transitions, and correction/version behavior after publication.

## 6.2 Firm administrator journey

### Journey UJ-SVW-02 — Set up a firm workspace and member access

- **Persona:** Firm owner/administrator
- **Goal:** Make the firm's workspace and access available to its engineer.
- **Trigger:** The firm begins using Aetos Flow or needs to manage a member.

**Steps:**

1. The administrator establishes or opens the firm's workspace using the selected customer sign-in flow.
2. The administrator adds or manages member accounts and their access.
3. The system checks membership and permissions on the backend before showing firm data.
4. The engineer signs in and works only within the authorized firm.

- **Outcome:** The engineer can access the firm's work while unrelated firm data stays protected.
- **Related FRs:** FR1.1.1–FR1.1.4.

**Open details:** Sign-in, invitations, account recovery, role permissions, and the billing/subscription approach.

## 6.3 Cross-functional journey boundaries

The initial visit has one lead engineer and does not include invited evidence contributors or a separate engineering reviewer role. The administrator manages the firm workspace and member access; the administrator is not assumed to make engineering decisions. Any future multi-person review or second-person publication approval requires a separate product decision.
