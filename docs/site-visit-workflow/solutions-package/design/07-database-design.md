# 7. Database design

## 7.1 Persistence approach

Use Convex's managed document database through Convex 1.46.0 and a typed `convex/schema.ts`. The current schema is empty. Do not introduce an external relational database for this workflow. Convex's managed database engine has no separately pinned version in the application manifest.

The entities and fields below are logical design. Confirm representative equipment import columns, privacy classification, retention, and exact status enums before implementation. Do not store evidence bytes directly inside ordinary documents; store a validated storage ID and metadata reference.

## 7.2 Common modeling rules

- Use Convex-generated table IDs; reference foreign records using typed `v.id("table")` validators.
- Include a validated `firmId` on each customer-owned record to support bounded firm-scoped queries. Set it from a trusted parent record in the mutation, never from an unchecked client assertion.
- Store `createdAt` and `updatedAt` as server-generated UTC milliseconds; record `createdBy`/`updatedBy` identity for meaningful user decisions.
- Prefer explicit unions/enums for lifecycle states. Do not use `any` or free-form state strings.
- Persist source attribution and version/revision references wherever data is imported, observed, suggested, changed, reviewed, or published.
- Use append-only records for engineer decisions and published revisions. Mutable drafts must never mutate a published revision.

## 7.3 Logical tables

| Table | Core fields (conceptual) | Relationships and constraints | Requirement trace |
|---|---|---|---|
| `firms` | name, status, createdAt, createdBy | Firm workspace root. | FR1.1.1 |
| `memberships` | firmId, authSubject/userId, role, status, createdAt | Unique active membership for identity/firm; role enum initially owner/admin or engineer only if approved. | FR1.1.2–4 |
| `projects` | firmId, name, site context, status, timestamps | Belongs to firm. Exact customer/site fields are TBD. | FR2.1.1 |
| `siteVisits` | firmId, projectId, leadMembershipId, visit dates, workflow state, timestamps | One assigned lead; state transitions validated in Convex. | FR2.1.1–4 |
| `equipment` | firmId, projectId, stable equipment identity, source/import identifiers | Persistent identity may recur across visits; dedupe rules are open until import formats/identifiers are known. | Data Requirements §§8.1, 8.4–8.5; readiness condition 5 |
| `visitEquipment` | firmId, siteVisitId, equipmentId (optional for unmatched), snapshot fields, observation state, source refs | Immutable baseline snapshot plus controlled visit observations; distinguish `notObserved` from confirmed missing. | FR2, FR4.1.5; BR-SVW-010 |
| `evidenceItems` | firmId, siteVisitId, storageId, kind, capturedAt, capturedBy, association, uploadState, reviewState, checksum/size where feasible | Storage ID is not permission. Metadata binds file to authorized firm/visit; local pending records are not server records. | FR3.1.1–6; BR-SVW-005–008 |
| `suggestions` | firmId, siteVisitId, visitEquipmentId, proposed field/value, sourceEvidenceIds, processing state | Never itself changes an accepted equipment value. | FR4.1.2–3; BR-SVW-009 |
| `engineerDecisions` | firmId, siteVisitId, suggestionId, decision, resulting value, actor, decidedAt, source refs | Append-only decision/audit record. | FR4.1.3–4; BR-SVW-007/009 |
| `deliverableRevisions` | firmId, siteVisitId, type (`schedule`/`report`), revision, content/reference, reviewState (`draft`/`inReview`), createdAt | Unique increasing revision per visit/type; immutable once included in an official package. | FR5.1.1–4; BR-SVW-011–014 |
| `deliverablePackages` | firmId, siteVisitId, packageRevision, scheduleRevisionId, reportRevisionId, state, approvedBy/At, publishedAt | One record binds the schedule and report revisions; publish this record atomically only when both revisions are complete and approved. Preserve prior package revisions. | FR5.1.1–4; recommended paired-publication rule |
| `measurementEvents` | firmId, siteVisitId (optional where appropriate), eventType, occurredAt, minimal measure payload | Minimize personally identifiable content; retention and access require privacy decision. | FR6.1.1–4 |

## 7.4 Key indexes

Create indexes only for bounded product queries and authorization checks:

- `memberships.by_user_and_firm` for identity/firm membership lookup.
- `projects.by_firm_updated` for authorized project lists.
- `siteVisits.by_firm_updated`, `siteVisits.by_project`, and `siteVisits.by_lead` for project and assigned-work views.
- `equipment.by_firm_project` for persistent equipment selection/deduplication.
- `visitEquipment.by_visit` and `visitEquipment.by_equipment` for visit snapshots/history.
- `evidenceItems.by_visit_state` and `evidenceItems.by_visit_captured` for unresolved/pending/review queues.
- `suggestions.by_visit_state` and `engineerDecisions.by_suggestion` for review and decision history.
- `deliverableRevisions.by_visit_type_revision` for current/official revision lookup.
- `deliverablePackages.by_visit_revision` for the official paired output and prior published package history.
- `measurementEvents.by_firm_event_time` for pilot measure aggregation with bounded retention.

All queries still verify firm membership and relevant assignment even when an index includes `firmId`.

## 7.5 Relationship sketch

```mermaid
erDiagram
  FIRMS ||--o{ MEMBERSHIPS : contains
  FIRMS ||--o{ PROJECTS : owns
  PROJECTS ||--o{ SITE_VISITS : has
  MEMBERSHIPS ||--o{ SITE_VISITS : leads
  PROJECTS ||--o{ EQUIPMENT : identifies
  SITE_VISITS ||--o{ VISIT_EQUIPMENT : snapshots
  EQUIPMENT ||--o{ VISIT_EQUIPMENT : observed_as
  SITE_VISITS ||--o{ EVIDENCE_ITEMS : captures
  VISIT_EQUIPMENT o|--o{ EVIDENCE_ITEMS : supports
  EVIDENCE_ITEMS }o--o{ SUGGESTIONS : sources
  SUGGESTIONS ||--o{ ENGINEER_DECISIONS : reviewed_by
  SITE_VISITS ||--o{ DELIVERABLE_REVISIONS : produces
  SITE_VISITS ||--o{ DELIVERABLE_PACKAGES : publishes
  DELIVERABLE_REVISIONS ||--o{ DELIVERABLE_PACKAGES : includes
  SITE_VISITS ||--o{ MEASUREMENT_EVENTS : measures
```

## 7.6 Schema evolution and lifecycle

Convex schema changes are deployed through the existing Convex schema/codegen workflow; there is no SQL migration tool configured. Prefer additive changes, backfill through explicit reviewed migrations/actions when required, and retain old published snapshots. Document rollback and data-repair steps for each increment that introduces customer records.

Retention, archival, deletion, backups, audit duration, and evidence cleanup are undecided. Before storing real evidence, define coordinated deletion for metadata and bytes and verify backups/recovery. Never infer indefinite retention. Local offline queue records are owned by the later field client and need a separate device lifecycle design.
