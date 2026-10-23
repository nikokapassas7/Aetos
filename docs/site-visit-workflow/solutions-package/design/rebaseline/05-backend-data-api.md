# Backend, data, and API design

## Backend ownership

Convex remains the shared domain boundary. Next.js components call generated typed Convex APIs; client code does not own authorization, promotion of approved values, import matching, state transitions, or impact dispositions. New functions should follow existing domain grouping (`projects`, `preparation`, `evidence`, `deliverables`) and be split into project-register/change-control/delivery domains as they emerge.

## Proposed domains and operations

| Domain | Read operations (conceptual) | Write operations (conceptual) |
|---|---|---|
| Project register | list/search equipment by project/location/system; equipment detail/history; source detail/status | create/update draft equipment; import preview/commit; link existing visit row; add source/spec value |
| Change control | pending changes by project/reviewer; change detail and potential deliverables | propose/withdraw; review approve/edit/reject/return; record impact disposition |
| Delivery coordination (P2) | stages/deliverables by project and assigned member; readiness summary | instantiate template; assign/reassign; submit for review; return/accept; add dependency/blocker |
| Site reconciliation (P3) | visit evidence linked to project asset; discrepancy detail | associate/unassociate; propose project update from evidence; human review |
| Access/admin | project memberships/roles and firm state | invite/remove/change role under firm/project policy |

These are design-level capabilities, not final exported function names. Every operation receives identity from authenticated server context; never accept a trusted `firmId`/member identity from the client without resolving and validating it.

## Data consistency and concurrency

- Include firm ID on all firm-owned documents and project ID on project-owned data; validate parent ownership on writes.
- Use bounded indexes for firm/project, project/status, project/equipment, equipment/value, reviewer/status, and source relations as needed. Avoid unbounded table scans for project lists.
- Mutations validate current state and expected revision. If a concurrent update has changed the record, return a conflict with current revision for user resolution; never last-write-wins an approved value silently.
- Idempotency keys apply to import commits, evidence links, and retryable operations where duplicate submission is possible.
- Keep current-value view derivable from accepted revisions so audit history cannot drift from active values. A denormalized current pointer is acceptable only if updated atomically with the revision event.
- Store time values consistently in UTC numeric timestamps as the existing code does; render in user locale/timezone.

## Source/file access

Use current storage provider for small project specs/evidence only if its file limits and access model fit the pilot. Store file metadata and access links under project scope. Generate authorized, short-lived downloads or use the product's existing authenticated file mechanism; never return permanent public storage URLs for confidential project files. Link-only sources must record URL/access check and may become unavailable; preserve citation metadata if content is inaccessible.

## Import workflow

1. Upload/choose source.
2. Parse/preview supported formats and map columns.
3. Show candidate match, duplicate/ambiguity, invalid units/values, and unknown columns.
4. User chooses create/link/skip per ambiguous row.
5. Commit idempotently; preserve raw source file and row values.
6. Report counts and failures; allow safe retry without creating duplicate assets.

A CSV-first implementation is the smallest path given existing equipment import code. XLSX support is conditional on pilot input formats and parser/security review.

## Error contracts

Return typed domain errors for unauthenticated, unauthorized, not found, invalid state transition, stale revision/conflict, validation failure, unsupported import, partial import, missing/inaccessible source, and storage failure. The UI must distinguish retryable errors and not expose cross-firm record existence.
