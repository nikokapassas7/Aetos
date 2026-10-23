# 5. Business Logic & Rules

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

> **Part of:** [Aetos Flow — Site visit workflow enhancement spec](../../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)

Rules below preserve confirmed product and repository safeguards. The complete visit-state model, error/retry policy, required equipment fields, and post-publication correction rules are not yet decided; this section does not invent them.

## 5.1 Firm and visit ownership rules

| Rule ID | Rule | Applies to | Enforcement / trace |
|---|---|---|---|
| BR-SVW-001 | Customer or survey data may be read or changed only after the request has an authenticated customer identity, valid firm membership, and the required permission. | All customer-data operations | Server-side Convex authorization; CON-003, RSK-001 |
| BR-SVW-002 | A member may access only data belonging to a firm for which that member has permission. | All firm data | Enforce at the backend data boundary; CON-003, RSK-001 |
| BR-SVW-003 | Each first-workflow site visit has one assigned lead engineer who owns the visit. Invited visit contributors are outside this release scope. | Visit setup and work assignment | Validate at visit creation/change; DEC-002 |
| BR-SVW-004 | Firm setup and member access are administered by the firm owner/administrator; engineering judgments remain with the lead engineer. | Firm setup and survey work | Enforce permissions after the detailed role matrix is decided; DEC-003, CON-001 |

## 5.2 Evidence and engineering rules

| Rule ID | Rule | Applies to | Enforcement / trace |
|---|---|---|---|
| BR-SVW-005 | A device-saved or queued photo/note is not a successful upload. The system may mark it server-uploaded only after service confirmation. | Evidence transfer and status | Backend confirmation; UI reflects the same state; CON-002, RSK-002 |
| BR-SVW-006 | Evidence lifecycle states must distinguish device-saved, queued, server-uploaded, processed, and reviewed. Processing may be inapplicable when no processing occurs. | Field capture and review | Preserve state transitions; CON-002 |
| BR-SVW-007 | Original evidence and source attribution must remain available when extracted information or a suggestion is accepted or changed. | Evidence, suggestions, and records | Store source references and decision history; CON-002, RSK-003 |
| BR-SVW-008 | Evidence without a confirmed equipment match must not be silently attached to an equipment record. Keep it visibly unmatched or associated with a known location until a person resolves it. | Evidence association | Explicit engineer action; RSK-003 |
| BR-SVW-009 | A system suggestion is provisional until an engineer accepts or changes it. The engineer may also reject it. AI must not independently make an engineering conclusion. | Suggestion processing and records | Require an explicit engineer decision; CON-001, RSK-004 |
| BR-SVW-010 | **Not Observed** is not equivalent to missing equipment. Only a person may confirm equipment as missing. | Survey status and reporting | Separate data values and transitions; CON-002 |

## 5.3 Review and publication rules

| Rule ID | Rule | Applies to | Enforcement / trace |
|---|---|---|---|
| BR-SVW-011 | Work in **In Review** is not an official published deliverable. | Schedule/report workflow | Display and persist a state distinct from **Published**; DEC-005, RSK-005 |
| BR-SVW-012 | A lead engineer must review and approve the schedule and report before they are published as official deliverables. | Publication | Require explicit approval action; FR5.1.3 |
| BR-SVW-013 | The system must clearly identify the official published schedule and report for the visit. | Published output | Use a distinct published state/label; FR5.1.4 |
| BR-SVW-014 | The system must not silently overwrite a published deliverable when a later correction is made. The exact revision/version process remains open. | Post-publication corrections | Preserve official output until a product decision defines revision behavior; RSK-005 |

## 5.4 Calculations and measures

No engineering calculation or numeric KPI threshold has been approved for this feature. The pilot measures have these agreed meanings:

- **Time to deliverables:** elapsed time from the end of the site visit to completion of both the equipment schedule and report.
- **Evidence-related follow-up:** number of completed visits requiring follow-up because required evidence was missing.
- **Suggestions accepted without correction:** share of equipment suggestions accepted without the engineer changing the suggested information.
- **Engineer confidence:** engineer-reported confidence in the final records and report; rating method remains open.
- **Successful evidence uploads:** share of photo/note upload attempts confirmed stored by the service.
- **Saved evidence loss:** count of photos/notes reported saved on a device but not recoverable from the device or service.

The product team and pilot engineers set baselines and targets during the pilot; do not hard-code invented values.

## 5.5 Validation rules and state transitions

| Entity / input | Rule | Error behavior |
|---|---|---|
| Customer data request | Identity, firm membership, and permission must be verified before returning or changing data. | Deny safely without revealing whether another firm's record exists. |
| Equipment import | Invalid or rejected rows/fields must be identified; input must not be silently discarded. | Explain which rows/fields need attention; exact validation messages await the equipment-field definition. |
| Evidence upload | A transfer failure or pending state must not be represented as success. | Keep the item visible as pending/failed and make recovery behavior clear; exact retry policy is open. |
| Suggestion decision | A suggestion remains unconfirmed until an engineer accepts or changes it. | Preserve the source and do not apply the suggestion as an engineering conclusion. |
| Not Observed / Missing | These are separate values; a system inference alone cannot mark an item missing. | Require an explicit human confirmation for missing. |

### Confirmed state distinctions

```text
Evidence: Device-saved → Queued → Server-uploaded → Processed (if applicable) → Reviewed
                              ↘ Upload failure / retry behavior: define during design

Deliverables: In Review → Published (official)
```

Only the distinction between **In Review** and **Published** is decided for visit states. Exact earlier states, actions, and post-publication revision transitions remain open. Evidence state names above express required distinctions; design may choose user-facing wording while preserving those meanings.
