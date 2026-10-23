# Security design

## Trust boundaries

- **Firm boundary:** owner/admin/member identity and firm membership.
- **Project boundary:** membership and role to view/edit/propose/review specific project content.
- **File boundary:** project-scoped evidence/spec/drawing files; access must be authorized for each operation.
- **Decision boundary:** proposing and approving a value are separate permissions; automation cannot cross the boundary.
- **External-source boundary:** links/imports from Autodesk, PIM, cloud drives, email, or ERP remain untrusted input until verified and authorized.

## Authorization model

Extend existing Convex access helpers. Each new function resolves the authenticated subject, active firm membership, project ownership, project membership/role, and operation permission. Proposed minimum actions:

- `view_project`: read project records, approved and proposal history, source metadata.
- `edit_project_record`: create/import/update draft equipment and source links; propose changes.
- `review_project_change`: accept/edit/reject/return proposals; confirm impact disposition.
- `manage_project_workflow`: configure stage templates, assign/reassign work, manage due dates.
- `manage_firm`: invite/remove firm users and manage firm settings; never grants accidental cross-firm access.

Map current owner/admin/engineer role names to these actions in one server-side policy. Default unknown or missing scope to deny. Permit project-specific membership only if a concrete pilot needs it; otherwise derive access from active firm membership plus explicit project role defaults.

## Data and file controls

- Validate firm/project parent IDs on every mutation, upload reservation, download URL, export, and background action.
- Never trust a client-supplied role, `firmId`, uploader, approver, or audit timestamp.
- Preserve audit events for membership changes, project record modifications, approvals, source/file changes, and deliverable review.
- Log metadata and operation IDs, not raw confidential drawing content or extracted values in general logs.
- Use restricted file access and short-lived authorization where supported. A removed member loses access immediately to subsequent record/file reads; define behavior for already downloaded copies through customer policy.
- Establish deletion and retention rules for source files, evidence, derived values, and backups before customer use.

## AI and engineering accountability

Any future parser/AI may create a cited draft proposal with source page/region and confidence, but it cannot set current/approved status, certify a value, or mark deliverables unaffected. The product must retain original source and display reviewer identity/decision. Human engineers remain accountable for the design decision.

## Readiness gates

Before real data: verify production Clerk configuration, account recovery, firm/project authorization for all new domains, storage controls, audit coverage, and data lifecycle/contract obligations. This design describes required controls; it does not claim an existing security audit has passed.
