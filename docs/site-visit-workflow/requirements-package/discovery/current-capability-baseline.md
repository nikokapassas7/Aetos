# Current capability baseline — MEP project delivery rebaseline

## Summary

The current working tree is materially beyond the older knowledge-base snapshot: Aetos Flow has firm authentication/roles, projects and visits, imported equipment, evidence handling, explicit engineer decisions, and revisioned visit deliverables. It remains a visit-centered mechanical survey workflow. It does not yet implement the proposed MEP design companion, a project-wide live spec register, stage/deliverable coordination, or external issue/transmittal.

## Capability matrix

| Capability | Status | Basis / limitation |
|---|---|---|
| Firm membership and role checks | Implemented in source | Clerk-connected identity and Convex firm/role access patterns; production readiness and real-customer approval are not established. |
| Project setup | Implemented | Project creation and project list. Projects lead into visits. |
| Site visit setup and CSV equipment import | Implemented | Visit-scoped equipment records preserve imported rows/headers/values. |
| Evidence upload and association | Implemented | Upload states and storage IDs; association can link evidence to equipment/location with history. |
| Engineer decisions and suggestion records | Implemented as data/workflow foundation | Human decision records and source evidence are modeled; automated extraction/AI processing should not be claimed without verifying its runtime path. |
| Draft/review/approved/published deliverable snapshots | Implemented | Visit-bound schedule/report snapshots with revision. This is not external sending/transmittal. |
| Project-wide selected equipment/spec library | Not implemented | Equipment is visit-scoped; no project room/system register or current-value dashboard. |
| Source documents and spec extraction | Not implemented as a project library | Evidence can be attached to visits; source-linked specification data and supersession are not the center. |
| Design stages and deliverable register | Not implemented | Current deliverables are generated visit snapshots, not design package milestones. |
| MEP-native task assignment/review | Not implemented | No design assignment, reviewer queue, dependency, or discipline context. |
| Visual schedule / drawing context | Not implemented | No room/system visual map connected to current equipment selections. |
| Issue package/transmittal | Not implemented | A publish status exists but not package recipients, delivery event, issue revision, or receipt tracking. |

## Implication

Repurpose the data foundation by shifting the canonical project record upward from a visit: project → building/area/room/system → equipment/spec value → source/revision/decision. Preserve visits as evidence sessions that can propose updates to this record. Add stage and deliverable coordination only after current-value lookup works end to end. Defer ERP/time accounting, full document management, native BIM authoring, broad AI automation, and transmittal integrations until validated demand and security expectations are understood.

## Confidence and caveats

Source was inspected in the current working tree. The adjacent knowledge base was last indexed on 2026-10-09 and describes a previous implementation snapshot; it must be refreshed after product decisions/implementation, but it was not used as proof of current code behavior. No production system behavior, customer dataset, or external firm workflow was tested in this discovery.
