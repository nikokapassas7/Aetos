# Traceability

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

This requirements-stage matrix connects user outcomes to requirements and future verification. No implementation or test-case IDs exist yet; those links are intentionally open until the feature is built.

| Source / objective | Requirement and design coverage | Verification | Status |
|---|---|---|---|
| Reduce time from visit end to completed deliverables (KPI-SVW-01) | FR5.1; FR6.1.1; AC-SVW-021–024; workflow and deliverable data design | Pilot measure; automated workflow checks | Specified; not implemented |
| Reduce evidence-related follow-up visits (KPI-SVW-02) | FR3.1; FR6.1.2; AC-SVW-009–014, 025 | Pilot measure; evidence completeness checks | Specified; not implemented |
| Improve suggestion and final-record reliability (KPI-SVW-03/04) | FR4.1; BR-SVW-009–013; AC-SVW-015–020, 026 | Suggestion review tests; pilot engineer confidence measure | Specified; not implemented |
| Protect evidence reliability (KPI-SVW-05/06) | FR3.1; NFR-REL-01; AC-SVW-010–013, 027 | Upload/retry and recovery tests; pilot measures | Specified; not implemented |
| Prevent cross-firm customer data access | FR1.1; NFR-SEC-01/02; AC-SVW-001–004 | Two-firm backend authorization tests | Blocking prerequisite; not implemented |
| Keep draft/review/publication meaningful and human approved | FR5.1; BR-SVW-014; AC-SVW-021–023 | State transition tests and human review | Specified; not implemented |
| Keep planned field workflow usable offline | FR3.1; NFR-UX-01; AC-SVW-010–012 | Device restart/interruption tests after platform decisions | Deferred design detail |

## Coverage gaps

- All requirements are specified but have no implementation mapping yet.
- Automated test identifiers and source paths will be added during implementation/quality planning.
- Mobile platform, offline persistence guarantees, file provider, and exact publication/version rules remain open and must be resolved before their acceptance criteria can be finalized for release.
