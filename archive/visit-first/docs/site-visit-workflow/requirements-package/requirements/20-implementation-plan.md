# Implementation plan

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

This is an ordered, high-level plan for INC-001. Resolve blocking product/design choices before implementing dependent behavior. Do not expose customer data during intermediate work until authentication and firm access are working.

1. Confirm the Convex Auth integration against the installed Next.js version; implement sign-in, stable user identity, firm workspace/membership, and server-enforced firm authorization.
2. Add validated Convex data models and functions for firm-scoped projects, visits, lead assignment, equipment lists, and preparation state.
3. Build the web preparation experience, including equipment import validation and clear empty, loading, and error states.
4. Decide evidence storage and mobile/offline boundaries; implement evidence metadata, authorized uploads, retry-safe acknowledgment, and distinct saved/uploaded/processing states.
5. Build the planned field capture client only after its platform and persistence guarantees are agreed; preserve pending evidence across supported interruptions.
6. Add evidence-backed processing/suggestion records with explicit engineer accept/edit/reject actions and provenance.
7. Build web review, schedule/report completion, In Review workflow, and a separately authorized Published transition with version history.
8. Add pilot measurement events/collection for the six agreed KPIs, minimizing personal data and keeping targets configurable for the pilot.
9. Verify firm isolation, evidence recovery, browser workflow, failure states, deliverables, and the project check; document anything blocked by external configuration or devices.

The current repository has only a sample web dashboard and a Convex health check. These are implementation steps, not completed capabilities. File storage provider, mobile platform, offline guarantees, detailed role permissions, import formats, and publication/version rules remain design gates.
