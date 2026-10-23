# Raw architectural observations — MEP project delivery workspace

**Discovery date:** 2026-10-20. Current working tree inspected; KB snapshot is older and treated as stale.

## Current runtime shape

- One repository with a Next.js App Router web workspace under `apps/web` and co-located Convex backend under `convex`.
- Clerk identity integration is configured. Firm, membership, invitation, project, visit, equipment, evidence, suggestion, engineer decision, field state, and deliverable package tables/functions are present in the working tree.
- Project UI uses authenticated queries/mutations and provides firm/project administration and visit preparation/review surfaces. It remains visit-centered in its data model: equipment and deliverable packages are keyed to a site visit.
- Evidence storage uses Convex storage IDs and explicit pending/uploaded/reviewed states. Equipment suggestion/decision records retain source evidence and revisions.
- Deliverable packages snapshot a schedule/report and transition through draft, in review, approved, and published. The published state is internal state; no external package sender/transmittal or receipt workflow exists.
- Current browser app and backend are in the same product repository. No mobile client or Revit plugin exists.

## Current integration boundary

```mermaid
flowchart LR
  User[Authenticated firm member] --> Web[Next.js web workspace]
  Web <-->|Typed Convex API| Convex[Convex backend: auth, firm/project rules, records]
  Convex --> Storage[Convex file storage]
  External[Revit/CAD, email, PIM/ERP] -. external/manual today .- Web
```

The exact production deployment, data-retention setup, and real customer-data readiness have not been verified here. Product requirements forbid using real customer evidence until identity/recovery/permissions are reviewed and verified.

## Existing workflow boundaries

- Firm access rules are centralized in Convex helpers and domain functions; do not duplicate in React.
- The current equipment import is visit-scoped. It preserves source row/header/value data but does not represent an active project-wide spec record.
- Evidence supports association to visit equipment/location and records association history.
- Engineer decisions are explicit, source-linked, and revisioned. New project selections should preserve this human-approval principle.
- Visit deliverable snapshots are revisioned; design-stage deliverables, assignments, and reviews do not exist as a project delivery system.

## Product impact

The main structural change is promoting equipment/spec truth from visit scope to project scope and adding the hierarchy of room/system/equipment/source/value/revision. Visits become linked evidence sessions. This affects schema, access checks, import/reconciliation, UI navigation, existing deliverable links, and migration. A new project/deliverable coordination layer should be built after the register's basic lookup and approval flow is useful.

## Knowledge-base component selection and freshness

Using the KB capability index and one-hop dependency graph, the closest components were `home-dashboard`, `backend-status-widget`, `convex-health-query`, and `ui-primitives`. Their component descriptions are stale: they say the schema is empty and customer auth is not implemented, while the current working tree contains a domain schema and workflows. Source inspection supersedes these component bodies. The product-level context leaves remain useful for confirmed guardrails (human decisions, firm isolation, solo ownership), though the original visit-first product scope is superseded by the new requirements.

## Known source limitations

This is a code/workspace review, not a production deployment test. Do not claim that every access path is secure, that the product is production-ready, or that storage/recovery policy meets a customer contract solely because code contains the modeled workflow.
