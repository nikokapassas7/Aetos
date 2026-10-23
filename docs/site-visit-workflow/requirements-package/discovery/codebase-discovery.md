# Codebase discovery — current implementation

## Current architecture

- One Next.js App Router web application under `apps/web`, with a co-located Convex backend under `convex`.
- Clerk identity is connected to Convex. Firm memberships and roles (owner, admin, engineer) are modeled; firm-scoped authorization is implemented in shared Convex access helpers and domain functions.
- The current product is web-only. No Expo/React Native field client is present.

## Implemented product foundation

| Area | Existing implementation | Relevance to rebaseline |
|---|---|---|
| Firm workspace | Firm setup, memberships, invitations, role-aware access | Reuse for firm/project workspace; verify roles cover design collaboration and project-level scopes. |
| Projects and visits | Projects belong to a firm; site visits belong to projects and have a lead engineer | Project exists as a parent, but site visit remains the workflow anchor. |
| Equipment preparation | CSV import creates visit-scoped equipment rows and preserves source headers/values/row numbers | Reuse import path, but new project-wide register must not make visit the canonical owner. |
| Evidence | Evidence uploads, storage state, visit association, equipment/location link, association history | Reuse as supporting evidence and reconciliation input. |
| Suggestions and decisions | Suggestions and explicit engineer decisions are modeled; decisions retain source evidence and revisions | Preserve human approval and lineage invariants. |
| Deliverables | Revisioned deliverable packages store schedule/report snapshots and draft/review/approved/published states | Useful history foundation; not yet a project stage/deliverable register or outbound transmittal. |
| Project UI | Project workspace supports project and visit preparation workflows | Current navigation and information architecture are visit-centered. |

## Key model gaps relative to the new direction

1. Equipment is keyed to `visitId`; a live project register needs canonical project, room, system, and equipment relationships.
2. Equipment fields cover tag, description, and location, not specification values, units, source documents, selected product/model, approval state, supersession, or full revision history.
3. No project document/source library with revision metadata or extracted/curated spec values is present.
4. No design stage, discipline deliverable register, engineer assignment, workload, review cycle, or dependency model is present.
5. Current access rules should be reviewed for multi-member design collaboration before broadening who can view/edit project artifacts.
6. `published` is a deliverable state; no external package issue/transmittal, recipient tracking, or delivery receipt is implemented.
7. AI suggestion processing is represented in data/workflow concepts, but extraction/processing capabilities must be verified against current code before being promised.

## Constraints and current repository guidance

- Keep shared data rules and access checks in Convex and use its generated typed API.
- Do not expose customer data without firm and role checks.
- Preserve source attribution and raw evidence for proposed and accepted values.
- An engineer makes explicit decisions; AI never silently makes engineering conclusions.
- Do not treat `Not Observed` as `Missing`; only a human can confirm missing equipment.
- Build the smallest complete slice; no disconnected mock UI presented as a shipped feature.

## Evidence freshness

The knowledge base was last indexed on 2026-10-09 and describes an earlier starter dashboard with an empty schema. The current working tree contains substantial subsequent implementation. Source files were inspected directly for this discovery; KB component descriptions are treated as stale for current capability claims.
