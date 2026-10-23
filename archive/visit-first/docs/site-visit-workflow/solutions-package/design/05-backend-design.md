# 5. Backend design

## 5.1 Approach

Use Convex 1.46.0 and TypeScript 5.9.3 as the shared application backend. Group functions by product domain as capabilities arrive; keep queries and mutations narrow and typed. Convex is the only authority for identity, firm/visit authorization, workflow transitions, data validation, evidence metadata, and publication rules. This extends the health-only backend; these domain functions do not exist yet.

## 5.2 Logical layers

| Layer | Responsibility | Example domain area |
|---|---|---|
| Auth context | Resolve authenticated customer identity and fail closed if absent | Convex Auth integration (planned, version TBD) |
| Access helpers | Verify membership, role, firm ownership, lead assignment, and operation permission | Shared firm/project/visit guards |
| Domain functions | Validate and execute an allowed business action | `projects`, `visits`, `equipment`, `evidence`, `deliverables` |
| Persistence | Convex schema/tables and indexed queries | Firms/memberships, projects, visits, evidence metadata, decisions, revisions |
| Storage adapter | Issue/validate evidence storage operations and confirm completion | Convex storage candidate or selected provider |
| Measurement events | Record minimal events needed for pilot KPIs | Visit end, deliverable completion, upload result, follow-up flag |

No separate service layer or shared package is required before code reuse justifies it. Authorization helpers must be called from every protected function and tested at the data boundary.

## 5.3 Domain relationships

- A **Firm** has members and projects.
- A **Membership** binds one authenticated identity to a firm and role/access state.
- A **Project** belongs to one firm and has site visits.
- A **SiteVisit** belongs to one project and has exactly one lead engineer for this workflow.
- A persistent **Equipment** identity may appear in multiple visits; each visit keeps its own **EquipmentObservation** snapshot and source information.
- An **EvidenceItem** belongs to one firm and visit, can remain unmatched or location-associated, and may reference a persistent equipment item and/or visit observation.
- A **Suggestion** references one or more evidence sources. An **EngineerDecision** records explicit accept/change/reject and actor/time/source context.
- **DeliverableRevision** records schedule/report content for a visit. Publication points to an immutable revision; later changes create a new revision rather than overwriting the official one.
- **MeasurementEvent** stores only the minimum event facts needed for agreed pilot measures and is governed by privacy/retention decisions.

This separates persistent equipment identity from historical visit facts (Data Requirements §§8.1–8.5, readiness condition 5). Exact fields, indexes, and relationship cardinalities are defined in database design.

## 5.4 Function and validation conventions

- Queries return only records the caller is allowed to see; mutations recheck access and state at write time.
- Validate arguments with Convex validators and validate business invariants in the backend function, not only in forms.
- Use mutations for atomic state changes; use actions only for external I/O or longer processing where required. Do not create AI processing until the capability is designed and approved.
- Use stable client-generated operation IDs or backend idempotency records for upload finalization and retry-sensitive commands, so retries do not create duplicate logical evidence or publication records.
- Return typed domain errors for unauthenticated, forbidden, not found, invalid transition, validation failure, conflict/stale revision, unavailable storage, and transient service failure. Responses should not reveal another firm's record existence.
- Preserve source evidence and actor attribution when values are accepted or changed.

## 5.5 Backend verification

Use the existing Convex TypeScript/lint checks and focused function tests for valid and denied cases. Authorization must be tested for signed-out, wrong firm, firm-wide owner/administrator access, engineer lead access, and non-lead engineer denial. Include transition conflict, duplicate retry, partial upload/finalization, and immutable published revision cases. The root `npm run check` is the project workflow, but no checks have been run as part of this design-writing task.
