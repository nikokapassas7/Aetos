# Constraint register

| ID | Constraint | Source / certainty |
|---|---|---|
| CON-01 | Solo founder must be able to build and support a narrow, incremental product | User-confirmed |
| CON-02 | Current source architecture is Next.js + Convex in one repository; add layers only when needed | Repository guidance |
| CON-03 | Customer data access remains firm- and role-checked server-side | Repository guidance |
| CON-04 | Engineers retain authority over engineering decisions; any AI extraction is a proposal with source evidence | User and repository guidance |
| CON-05 | Preserve source lineage, revisions, actor, decision, and supersession history | User product direction plus existing provenance invariants |
| CON-06 | Existing code and many working-tree changes are present; no destructive cleanup/reset | Workspace state and repository guidance |
| CON-07 | Do not make a generic Kanban board the primary workflow | User-confirmed |
| CON-08 | Site visit reconciliation remains part of product but not the lead value proposition | User-confirmed |
| CON-09 | Initial product should be MEP-wide; data-center specialization is not a requirement | User preference; pilot niche undecided |
| CON-10 | No real customer data until production identity, account recovery, and permissions are reviewed and verified | Repository guidance |
| CON-11 | Privacy regime, contractual terms, retention, residency, backup, uptime, and accessibility targets are not yet known | Explicitly unresolved in project context |
| CON-12 | Avoid claiming native Revit, BIM, document-management, ERP, or email integration before implementation and customer validation | Current product boundaries and market scan |

## Technical/non-functional values not yet set

No numeric availability, latency, firm/member/project scale, file-size, retention, or recovery objectives have been confirmed. Define these after target firm/project volume and pilot security requirements are known. The MVP must at least provide clear loading/error/empty/success states, firm/project access enforcement, recoverable document/evidence failures, and an audit trail for accepted data changes.
