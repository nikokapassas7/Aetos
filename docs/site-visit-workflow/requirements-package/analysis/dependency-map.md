# Dependency map

## Existing dependencies to reuse

| Dependency | Current role | Required treatment |
|---|---|---|
| Next.js web workspace | Current project/visit/admin UI | Add project-centric information architecture without creating a second app. |
| Convex | Shared application data and domain logic | Keep canonical workflows, access checks, and consistency rules server-side. |
| Clerk | Authenticated identity | Preserve identity context; verify firm/project membership on all new queries and mutations. |
| Existing firms/memberships/projects | Firm-scoped tenancy and project container | Extend with project collaboration and new design roles only as needed; never trust client-supplied firm IDs. |
| Existing CSV import, evidence, decisions, deliverable snapshots | Survey foundation | Migrate/bridge visit-scoped items toward project-level source-linked equipment without losing provenance. |

## New product dependencies

- Project hierarchy: project, building/area, room, system, equipment, spec value.
- Source-document metadata and revisions (files remain source artifacts; each extracted/manual value links to a document/page/row or evidence item).
- Change/event history with actor, timestamp, reason, prior/current state, reviewer decision, and supersession relation.
- Configurable stage and deliverable templates with per-project instances, owners, review states, dependencies, and due dates.
- Search/filter and fast workspace navigation; scale/pagination limits to be designed.
- Optional drawing/document link/thumbnail support; true Revit/model integration is not assumed for MVP.

## External integration dependencies (defer unless discovery proves necessary)

Autodesk/Revit or ACC, SharePoint/Box/Drive, email/calendar, ERP/timekeeping, and external package delivery. Each integration needs customer authorization, vendor-specific API review, permissions mapping, and failure handling. MVP should permit links/imports and manual source registration before promising synchronization.

## Sequence constraints

Identity/access and source/revision data model precede project register. Project register precedes change impact and design coordination. Visit reconciliation must target the project canonical record only after human acceptance. Transmittal needs approved deliverable package and audit history first.
