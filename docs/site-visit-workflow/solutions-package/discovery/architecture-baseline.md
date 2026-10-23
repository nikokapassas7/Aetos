# Architecture baseline — MEP project delivery workspace

**Feature:** `site-visit-workflow` (existing active feature)  
**Baseline date:** 2026-10-20  
**Requirements basis:** [Conditional requirements readiness](../../requirements-package/review/readiness-verdict.md)  
**Evidence source:** current working tree; the KB architecture and component pages are stale by 11 days relative to this code and describe an earlier starter app.

## 1. Executive summary

Aetos Flow is currently a web-only Next.js + Convex application with Clerk-connected identity and firm roles. Current workflows cover firm setup, projects, visit preparation, equipment import, evidence upload/association, explicit engineer decisions, and visit-bound deliverable snapshots. The existing domain is visit-centered; equipment belongs to a visit and schedules/reports are visit snapshots.

The proposed product shifts the canonical record to the project: room/system/equipment/specification values with source, revision, freshness, and explicit approval. Visits become linked evidence sessions. A later thin design coordination layer adds configurable stages, deliverables, assignments, and review. No mobile client, external PIM/ERP integration, native Revit sync, or issue/transmittal is part of P0.

## 2. Existing architecture (source-observed)

- **Web:** `apps/web`, Next.js App Router, React, TypeScript, Tailwind; Clerk identity integration. Exact package versions are pinned or ranged in the current manifests/lock file.
- **Backend:** Convex in `convex/`; shared schema/domain functions for firms, membership/invitation, project, site visits, equipment, evidence, suggestions, engineer decisions, field states, and deliverable packages.
- **Storage:** Convex storage IDs are used for visit evidence.
- **Access:** domain access helpers check authenticated membership/roles; keep the checks server-side and extend them for new project records.
- **Client:** web workspace is the only client. No field/mobile app exists in this repository.
- **External connections:** No project source synchronization with Revit/Autodesk, Newforma, SharePoint, or ERP is included in this scope.

## 3. C4 Level 1 — product context

```mermaid
flowchart LR
  PM[MEP project manager] -->|Create stages, assign work, monitor readiness| Aetos[Aetos Flow project workspace]
  Engineer[MEP design engineer] -->|Look up current equipment/spec values; propose changes| Aetos
  Reviewer[Discipline lead / technical reviewer] -->|Review and approve project-record changes| Aetos
  Field[Field engineer] -->|Later: link site observations and photos| Aetos
  Aetos <-->|Authoring and design model remain external| Revit[Revit / AutoCAD]
  Aetos <-->|Source files may be linked/imported; integration TBD| Docs[Document/PIM systems]
  Aetos <-->|Firm accounting/resources stay external| ERP[Deltek / Monograph / BQE or other ERP]
  Aetos -. later .-> Transmittal[Permit/tender package issue and receipt log]
```

The project workspace is a companion and coordination layer. It should not claim a live/synchronized model unless an implemented integration can prove sync state. User personas and buyer are still hypotheses.

## 4. C4 Level 2 — target container view

```mermaid
flowchart LR
  Team[Authenticated firm/project members] --> Web[Next.js web workspace]
  Web <-->|Typed queries/mutations/actions| Convex[Convex domain backend]
  Convex --> Data[(Convex project records and audit history)]
  Convex --> Files[(Convex file storage or selected source storage)]
  Revit[Revit / AutoCAD] -. manual import/link in P0 .-> Web
  PIM[Newforma / Autodesk Docs / SharePoint] -. manual source link/import in P0 .-> Web
  ERP[Finance/resource tools] -. out of scope .-> Web
  Mobile[Future field app] -. later: shared access/evidence .-> Convex
```

## 5. Architectural pivot

### Existing domain

`firm → project → siteVisit → equipment/evidence/decisions → visit deliverable snapshot`

### Proposed domain

`firm → project → stage/deliverables` and `project → building/room/system → equipment → spec values → source/revision/decision`; `siteVisit → project equipment/location → evidence/observation → proposed change`.

The primary implication is additive data modeling and migration. Do not repurpose visit-specific equipment rows in place if that changes the historical meaning of past visit reports. Link or migrate with origin references and human review for ambiguity.

## 6. Trust and access boundaries

- Every read/write/file operation stays firm/project scoped in Convex. New project-role permissions must be mapped from existing firm owner/admin/engineer roles without relying on client UI hiding.
- Source files and evidence may contain sensitive building infrastructure details. Access, retention, recovery, and any required data residency must be resolved before real project data is used.
- Human reviewer decision is the only way a proposal becomes current/approved. AI extraction, new source arrival, and site observations can only create suggestions.
- Source lineage and prior values are retained. Source status communicates whether a value is manually curated, linked, or truly synchronized.
- Potentially affected deliverables are not an exhaustive automated impact analysis; owners confirm dispositions.

## 7. Design drivers and constraints

1. **Data trust over automation:** show exact source/revision/approval and avoid false “current” claims.
2. **Second-monitor utility:** fast search and compact room/system/equipment lookup; leave Revit/CAD authoring in place.
3. **MEP-native coordination:** stage/deliverable views connect systems and engineering outputs; assignments are thin and non-financial.
4. **Incremental delivery:** one repo, one product surface, small vertical slices; no new mobile app, services, or integrations in P0.
5. **Backward compatibility:** preserve current visit evidence/decision/deliverable history and firm isolation.

## 8. Open decisions for design

- Exact source-file storage and whether P0 supports uploads, links, or both.
- Canonical equipment identity and hierarchy (multi-building, duplicate tags, changing room names).
- Typed field schema, value units, source precedence, conflict handling, and freshness rules.
- Migration/bridge from visit equipment rows to project equipment and existing snapshots.
- Review roles, project scope, membership removal, and audit retention.
- Stage/deliverable template model and project override behavior.
- Search scope/performance and compact companion UI behavior.
- Numeric pilot performance/accessibility/security requirements and production-readiness gate.
