# 8. Data Requirements

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

> **Part of:** [Aetos Flow — Site visit workflow enhancement spec](../../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)

This is a business-level data inventory, not a Convex schema. Attribute details, data classification, retention, and deletion rules must be confirmed during design/security work before real customer data is used.

## 8.1 Core Entities

| Entity | Description | Key business information | Relationships |
|---|---|---|---|
| Firm workspace | A mechanical engineering firm's isolated working space. | Firm identity/name; membership and access settings. Exact fields TBD. | Has members, projects, and associated customer work. |
| Firm membership | A person's authorized relationship to one firm. | Identity reference, firm, role/access state. Sign-in provider and profile fields TBD. | Belongs to a firm and an authenticated identity. |
| Project | A firm's customer/site engagement containing one or more visits. | Project/site identity and descriptive context; exact fields TBD. | Belongs to a firm; has site visits. |
| Site visit | One lead engineer's survey work at a project/site. | Project, assigned lead, relevant visit dates/times, workflow state. Full state list TBD. | Belongs to a project; has equipment records, evidence, and deliverables. |
| Equipment record | Imported or engineer-reviewed information about a mechanical equipment item. | Equipment identifier/description, imported/observed information, observation state, source references. Exact fields TBD. | Belongs to a visit; may be supported by evidence and suggestions. |
| Evidence item | A photo or note captured for a visit. | Evidence kind/content reference, capture/source context, visit, optional equipment/location association, transfer/processing/review states. | Belongs to a visit; may be associated with equipment/location; can support suggestions and records. |
| System suggestion | Proposed equipment information derived from evidence, when this capability is available. | Target field/value, source evidence, unconfirmed/decision state; confidence fields TBD. | References a visit/equipment item and supporting evidence. |
| Engineer decision | The lead engineer's accept/change/reject action on a suggestion or record. | Decision, actor, time, resulting value, source context. | Applies to a suggestion or record and references source evidence. |
| Deliverable | An equipment schedule or site-visit report for a visit. | Type, visit, content/reference, **In Review** or **Published** state, approval/publication details. Format and version rules TBD. | Belongs to a visit and is based on reviewed equipment/evidence. |
| Pilot measure observation | Data used to calculate an agreed outcome or evidence-reliability measure. | Measure, relevant event/time/result, visit association where needed. Exact event model TBD. | Derived from visit, evidence, suggestion, deliverable, or pilot feedback events. |

## 8.2 Source of truth and retention

| Entity | Expected source of truth | Retention |
|---|---|---|
| Firm workspace | Internal workspace record established by the firm administrator. | Not decided; resolve before real customer data. |
| Firm membership | Mixed: identity comes from the selected customer-authentication service; firm role/access is maintained in the product. | Not decided; resolve with account deletion policy. |
| Project and site visit | User-provided and maintained in Aetos Flow. | Not decided; resolve before customer use. |
| Equipment record | Mixed: imported from an engineer-provided list and updated/confirmed through engineer review. | Not decided; source history must remain traceable. |
| Evidence item | User-captured content with metadata maintained by the product and selected storage service. | Not decided; resolve before storing real photos/notes. |
| System suggestion | Derived from evidence and other selected inputs. | Preserve enough history to explain an engineer decision; duration not decided. |
| Engineer decision | Entered by the lead engineer and maintained by Aetos Flow. | Duration not decided; needed audit history is open. |
| Deliverable | Derived from reviewed visit information and approved/published by the lead engineer. | Duration and post-publication version policy not decided. |
| Pilot measure observation | Derived from workflow events or entered as pilot feedback by the product team/engineer. | Pilot retention and de-identification policy not decided. |

No deletion schedule, backup retention, or audit-retention period has been approved for any entity. Do not infer indefinite retention.

## 8.3 Key attributes and working sensitivity

These are conceptual attributes only. “Required” means the workflow needs the concept; it does not prescribe a field name or database type. Sensitivity labels are provisional until the legal/privacy review.

| Entity / attribute concept | Required for workflow? | Conceptual type | Working sensitivity | Constraint / open point |
|---|---|---|---|---|
| Firm workspace identity | Yes | Reference / text | Confidential | Exact legal/business fields TBD. |
| Member identity and firm role | Yes | Reference / enum | Potentially restricted personal data | Use the selected identity service; exact profile data and roles TBD. |
| Project/site context | Yes | Text / reference | Confidential; site address may be sensitive | Exact site/client fields TBD. |
| Visit project and assigned lead | Yes | Reference | Confidential | One lead engineer per visit. |
| Visit end and deliverable completion times | Needed for KPI-SVW-01 | Datetime | Confidential | Event source and measurement precision TBD. |
| Equipment identifiers and survey values | Yes | Text / mixed values | Confidential customer data | Required equipment fields and types TBD from representative lists. |
| Observation state | Yes | Enum | Confidential customer data | Must distinguish **Not Observed** from confirmed missing. |
| Evidence content reference and kind | Yes | Reference / enum | Confidential; may contain personal or sensitive information | Photo/note format, file storage, size limits, and classification require decisions. |
| Evidence source, capture time, and visit context | Yes | Datetime / reference | Confidential | Preserve source attribution; exact metadata list TBD. |
| Equipment/location association | When known | Reference | Confidential | Uncertain association must remain unresolved until a person acts. |
| Evidence transfer/processing/review state | Yes | Enum | Confidential | Must distinguish device save, queue, confirmed upload, processing, and review. |
| Suggestion and source evidence | When suggestions are used | Mixed / reference | Confidential | Exact suggestion fields, uncertainty data, and processing details TBD. |
| Engineer review decision and resulting value | When a suggestion/record is reviewed | Enum / mixed / datetime | Confidential and person-linked | Preserve who decided and the source; detailed audit policy TBD. |
| Schedule/report content and publication state | Yes | Mixed / enum | Confidential customer deliverable | Contents, export types, publication identity, and revision rules TBD. |
| Pilot feedback/confidence rating | For KPI-SVW-04 | Enum/scale TBD | Potentially person-linked | Rating method and association with an individual or firm TBD; minimize collected data. |

## 8.4 Relationships

| Entity A | Relationship | Entity B | Cardinality | Description |
|---|---|---|---|---|
| Firm workspace | has | Firm membership | 1:N | A firm has authorized members; a member identity may participate in firms only according to the eventual access design. |
| Firm workspace | has | Project | 1:N | Projects are scoped to one firm. |
| Project | has | Site visit | 1:N | A project may have multiple visits. |
| Site visit | assigned to | Lead engineer membership | N:1 | Each visit has one lead; a lead may own multiple visits. |
| Site visit | has | Equipment record | 1:N | Equipment records form the visit's survey baseline and findings. |
| Site visit | has | Evidence item | 1:N | A visit may contain many photos and notes. |
| Equipment record | is supported by | Evidence item | 1:N | Evidence may remain unmatched or location-associated until the engineer links it to an item. |
| System suggestion | references | Evidence item | N:N | Suggestions must retain their supporting source evidence. Exact cardinality depends on processing design. |
| Engineer decision | applies to | Suggestion or reviewed record | N:1 | Decisions record the engineer's explicit action and the resulting information. |
| Site visit | produces | Deliverable | 1:N | A visit produces at least a schedule and a report; publication/version cardinality remains open. |
| Pilot measure observation | derives from | Workflow events / visit | N:1 or derived | Needed to calculate the agreed pilot measures; exact event model TBD. |

## 8.5 Historical Data Requirements

- Preserve original evidence and source attribution for extracted information and accepted or changed suggestions.
- Preserve enough decision history to show whether a suggestion was accepted, changed, or rejected and by whom.
- Keep evidence transfer, processing, and review states distinguishable over the workflow.
- Keep **In Review** work distinguishable from official **Published** outputs.
- Retention period, deletion behavior, backup, audit duration, and whether published outputs become immutable versions are not decided. Resolve these before real customer or pilot data is stored.

## 8.6 External Data Sources and Destinations

| Source/destination | Data | Direction | Frequency / status |
|---|---|---|---|
| Engineer-provided existing equipment list | Equipment baseline information | Into Aetos Flow | User-initiated import; file format and validation rules TBD. |
| Planned field app | Photos, notes, and capture context | Into shared backend/storage when connected | User-initiated or queued transfer; field app is not built. |
| Convex | Shared firm, visit, equipment, evidence metadata, review, and workflow records | Shared backend for future web/field clients | Intended architecture; current code only checks backend health. |
| Evidence storage capability | Photo/document content | Into selected service; references/status available to clients | Provider not selected. |
| Schedule/report recipient or export | Published customer deliverables | Out of Aetos Flow | Format, mechanism, and destination are not yet decided; no external integration is confirmed. |

