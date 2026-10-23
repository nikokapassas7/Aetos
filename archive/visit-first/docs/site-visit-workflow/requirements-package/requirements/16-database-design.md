# Data and database design

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

## Persistence approach

The existing backend is Convex. This document defines logical records and integrity needs, not a finalized Convex schema. The repository currently has no customer-domain tables; the first customer-data slice must establish authentication and firm access before exposing records. Confirm schema details during implementation design and use Convex's generated types.

## Logical record groups

| Record group | Purpose | Key integrity needs |
|---|---|---|
| Firm and membership | Isolate each engineering firm and its authorized users | Every customer record resolves to one firm; membership and role checks are enforced on the server. |
| Project and visit | Organize site visits and assign one lead engineer | Project and visit firm must match; visit owner must be an active firm member. |
| Equipment | Preserve imported baseline and survey observations | Preserve source/import context; distinguish Not Observed from confirmed missing. |
| Evidence metadata | Connect photos/notes to visit and optionally equipment | Preserve stable identity, capture source/time, association history, and separate transfer/processing/review states. |
| Evidence file | Store file content outside or through a selected storage mechanism | Access must be authorized by backend; file references cannot bypass firm checks. Provider and limits TBD. |
| Suggestion and review decision | Preserve proposed values and engineer action | Keep source evidence and previous value; accept/edit/reject is explicit and attributable. |
| Deliverable and publication | Represent schedule/report draft, review, and published version | In Review is distinct from Published; preserve the published snapshot and authorizing engineer. Version strategy TBD. |
| Pilot measurement | Support agreed success measures | Collect only necessary data; avoid unnecessary person-level tracking. Measurement model TBD. |

## Relationships and query needs

Firm → members/projects → visits → equipment and evidence → suggestions/review decisions → deliverables/publication. Common queries will list projects and visits within one firm, load one visit's equipment/evidence/review state, and retrieve deliverable versions. Every query must scope by authenticated firm membership, even when a client supplies an identifier.

## Schema, indexing, and migration

Use Convex tables, validators, and indexes appropriate to actual access patterns. Likely lookup keys include firm membership by user, projects by firm, visits by project/status/lead, and evidence by visit/status; exact indexes should follow query design. Keep migrations/schema changes reviewed with generated API types and data fixtures. Do not introduce a relational database or table/field names in this requirements-stage design.

## Retention and deletion

Retention periods, customer deletion/export, backup and restore, audit history duration, local device cleanup, and published-version retention have not been decided. Resolve them before storing real customer evidence. Never silently delete device-pending evidence; cleanup behavior must be explicit and safe.
