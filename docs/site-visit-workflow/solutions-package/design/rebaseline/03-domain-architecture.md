# Domain architecture and migration

## Proposed domain model

```mermaid
erDiagram
  FIRM ||--o{ PROJECT : owns
  PROJECT ||--o{ PROJECT_MEMBER : grants
  PROJECT ||--o{ LOCATION : organizes
  PROJECT ||--o{ SYSTEM : groups
  PROJECT ||--o{ PROJECT_EQUIPMENT : contains
  LOCATION ||--o{ PROJECT_EQUIPMENT : locates
  SYSTEM ||--o{ PROJECT_EQUIPMENT : groups
  PROJECT_EQUIPMENT ||--o{ SPEC_VALUE : has
  SPEC_VALUE ||--o{ VALUE_REVISION : changes
  VALUE_REVISION }o--|| SOURCE_REFERENCE : cites
  PROJECT ||--o{ DESIGN_STAGE : sequences
  DESIGN_STAGE ||--o{ DESIGN_DELIVERABLE : contains
  DESIGN_DELIVERABLE }o--o{ PROJECT_EQUIPMENT : affects
  PROJECT ||--o{ SITE_VISIT : observes
  SITE_VISIT ||--o{ EVIDENCE : captures
  EVIDENCE }o--o{ PROJECT_EQUIPMENT : supports
```

Entity names are conceptual; normalize only when query patterns justify separate tables. Convex documents carry firm/project identifiers for access checks, and indexes should match bounded project/record access patterns.

## Canonical data rules

- Project equipment identity must not be a tag string; tags can duplicate, change, or be missing. Use stable record ID plus project/firm scope and optional external/source identifiers.
- A location path can be incomplete, renamed, or unresolved. Preserve old label/source text and support later human remapping.
- A system/category is firm/project configurable; do not encode all MEP system taxonomies in a global enum.
- `SpecValue` holds the current chosen value as a view over immutable revisions/events, or a current pointer plus append-only revisions. Every accepted revision stores value/unit/type, source reference, source revision/location, actor, timestamp, reason, and reviewer decision.
- Source file metadata and source bytes are separate. A source may be an imported schedule row, uploaded PDF/spec, linked URL, site photo, or manually cited drawing; record source kind and access state.
- Add explicit `sourceLastVerifiedAt` and `verificationStatus`; never infer freshness from upload time alone.
- Current/approved status is derived from explicit reviewer decision, not latest creation time.
- Deliverable impact links are explicit and may be created by a user or contextual rule. Store the reviewer/owner disposition separately from the inferred relation.

## Additive migration from current schema

1. Add project-owned equipment/spec tables or equivalent documents with project/firm scope and indexes.
2. Add `projectEquipmentId` as an optional link on existing visit equipment/evidence/decisions; preserve `visitId` and legacy row fields.
3. Create project records from existing visit equipment only through idempotent migration jobs/commands; retain origin visit, row number, raw values, evidence IDs, and decision history.
4. Auto-link only records with deterministic provenance identifiers. Same tag alone is not a deterministic match; ambiguous rows remain reviewable candidates.
5. Keep existing deliverable package snapshots immutable and visit-bound. New design deliverables reference output revisions and project equipment; do not rewrite historic snapshots.
6. Provide reconciliation reporting (created, linked, ambiguous, skipped, failed) and retry safety before applying migration to customer data.
7. Keep a rollback/disable path until migration behavior is verified on synthetic fixtures and existing development data.

## Evolution boundary

Project stages, templates, and tasks should be separate from equipment records and linked by IDs. A design change may affect several deliverables; preserve many-to-many links and human disposition. Site visits supply evidence and observations, not the primary design data model.
