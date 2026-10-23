# Technical-debt assessment — MEP project delivery workspace

**Assessment date:** 2026-10-20. **Scope:** gaps that affect a project-centered MEP equipment/spec register and linked design coordination.

## Must resolve before handling real customer project data

| Gap | Required gate |
|---|---|
| Production identity, account recovery, and complete authorization review | Verify every query/mutation/file path enforces firm and project access; exercise unauthorized, wrong-firm, removed-member, and insufficient-role cases. |
| Data handling/security obligations | Confirm customer data classification, storage/region, retention/deletion, backup/recovery, contract, and applicable requirements before pilot. |
| File access and source evidence | Prove project-scoped storage access, authenticated file download, and lineage behavior for a removed or inaccessible source. |
| Operations | Define deployment owner, monitoring, support/contact path, and recovery expectation before external pilot. |

## Must design before project-record migration

| Gap | Design response |
|---|---|
| Equipment is visit-scoped, but new canonical record is project-scoped | Define stable project equipment identity and additive migration; preserve source row, visit, evidence, decisions, and snapshots. No tag-only auto-merge. |
| Spec values/revisions are not modeled as a project register | Define typed value, unit, source revision/location, current/proposed/superseded state, approval, conflict handling, and audit events. |
| Existing visits, suggestions, decisions, and deliverables must coexist | Establish links between existing visit evidence/records and project equipment; preserve old snapshots and their historical meaning. |
| Project collaboration needs more granular view/edit/review rights | Map existing firm roles to project-level permissions, including member removal and reviewer permissions. |
| Source freshness vs. external synchronization is easy to misrepresent | Expose last verified/source revision status; do not claim live sync absent an actual integration. |

## Should address during first implementation plan

- Specify import idempotency, partial failure recovery, duplicate/ambiguous match review, and unsupported file behavior.
- Specify concurrent changes/reviews, unit handling, conflicting source precedence, and stale-source workflows.
- Establish pagination/search behavior and seed representative project volumes.
- Define whether “potentially affected” deliverables are manually linked or derived from equipment context; no claim of complete automatic impact detection.
- Avoid new infrastructure packages until a concrete import/search/storage need proves the existing stack insufficient.

## Defer until validated need

- Revit/Autodesk Construction Cloud bidirectional sync, drawing overlays, external PIM/SharePoint/email integrations.
- Full firm resource planning, hours/budgets, accounting, billing, CRM, and ERP.
- AI extraction pipeline and new model/vendor dependency; first build manual curation and provenance that AI could later propose into.
- Package issue/transmittal and delivery receipts.
- Mobile app expansion; current work is web-first.

## Evidence limitations

Current code and user-provided repository guidance were inspected, not production deployment. Security, recovery, and supported data volume are not verified runtime claims. The adjacent KB components are older than current source and should be refreshed after the next shipped increments.
