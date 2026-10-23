# Solution architecture

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

## Architecture approach

Extend the existing Next.js web app and Convex backend as one product slice. The web app presents the workflow; Convex owns shared business rules, customer-data access checks, and durable workflow records for the web app and planned field app. The field app remains a later milestone and is not included in this initial web foundation. This is a target architecture, not current behavior.

## Main architecture drivers

| Driver | Requirement | Implication |
|---|---|---|
| Firm data must not cross customer boundaries | FR1; NFR security; AC-SVW-001–003 | Establish customer identity and firm membership before exposing customer data; enforce checks in Convex. |
| Evidence must remain attributable and recoverable | FR3; AC-SVW-008–014, 026–027 | Store evidence metadata and lifecycle separately from file bytes; represent local, uploading, uploaded, processed, and reviewed states distinctly. |
| Engineering conclusions stay human-controlled | FR4–5; BR-SVW-009–014 | Suggestions and extracted fields require review; preserve source evidence and accepted changes. |
| Later field app shares the same visit records | FR3; AC-SVW-009–014 | Keep shared domain rules and durable records in Convex; do not duplicate policy in clients. |
| Offline scope has unresolved implementation choices | NFR reliability; open decisions | Confirm local persistence, retry, device, and storage limits in design before implementation. |

## System context

```mermaid
flowchart LR
  Engineer[Lead engineer / site assessor]
  Admin[Firm owner / administrator]
  Web[Next.js web app]
  Field[Planned field app]
  Backend[Convex backend]
  Files[Evidence file storage provider TBD]
  Engineer --> Web
  Admin --> Web
  Engineer -. future capture .-> Field
  Web <--> Backend
  Field -. future shared workflow .-> Backend
  Backend -. authorized file operations .-> Files
```

## Components and responsibilities

| Component | Responsibility | Current state |
|---|---|---|
| Next.js web app | Visit preparation, evidence/recommendation review, schedule/report completion, firm administration | Existing sample dashboard only; feature workflows are not implemented. |
| Convex backend | Authenticated firm-scoped reads/writes, workflow rules, records, and storage authorization | Health check only; no customer auth or domain schema/functions yet. |
| Planned field app | On-site evidence capture and deferred upload | Not present in this repository. |
| Evidence storage | Store photo and note attachments with metadata/provenance | Provider and exact design undecided. |
| Customer identity | Sign-in and stable user identity shared across clients | Convex Auth is planned in project guidance, not configured; compatibility and sign-in method need confirmation in design. |

## Data flow

1. A signed-in user is resolved to a firm membership and role by the backend.
2. The lead engineer prepares a project visit and equipment list through the web app; Convex validates ownership and workflow rules.
3. Evidence is captured locally where offline support is available. Metadata records capture source, time, visit, optional equipment association, and upload/processing/review state.
4. On connectivity, the client requests authorized upload operations; the backend confirms server receipt. A local save is never shown as an upload success.
5. Processing may produce suggestions linked to their source evidence. The lead engineer reviews and accepts, edits, or rejects them.
6. The engineer completes schedule/report content, moves it to In Review, and separately publishes an approved version when the publication rule is defined.

## Deployment and boundaries

The current app is run locally and has no documented production hosting. Keep hosting, production environments, file vendor, retention, backup, and operational topology open. Customer-data functions and file access must not be implemented before identity and firm authorization are established. The existing Convex typed API is the boundary for shared data and rules; add Next.js routes only for a required external callback/platform integration.

## Principles

- Keep client screens thin and put shared rules and access checks in Convex.
- Preserve evidence provenance and distinguish saved, uploaded, processed, reviewed, and published states.
- Treat AI output as a suggestion that requires engineer action.
- Build only the web slice needed for the workflow; add the field app when its milestone is approved.
- Mark provider, lifecycle, and deployment choices as open until the design package resolves them.
