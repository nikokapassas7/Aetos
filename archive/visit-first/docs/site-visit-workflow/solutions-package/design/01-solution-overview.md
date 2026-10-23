# 1. Solution overview

## 1.1 Executive summary

Extend the current Next.js web app and Convex backend into a secure site-visit workflow for mechanical engineering firms. The web app will guide an authorized lead engineer through visit preparation, evidence review, suggestions, and final schedule/report work. Firm owners and administrators manage their workspace and member access, and may perform engineering workflow actions across their firm. Engineers are limited to visits they lead. Convex will own shared records, authorization, and business rules.

The current application has Clerk development sign-in, firm/team administration, project and visit preparation, and validated equipment-list import in the connected development environment. Convex checks firm and role permissions on every workflow operation. Production identity and real customer data remain gated until production configuration is reviewed. A field app and durable offline evidence transfer are later work; the design preserves a shared-backend boundary for that client.

## 1.2 Business context and users

- **Problem:** Evidence and equipment records can become disconnected, important information can be missed, and completing deliverables can take avoidable time.
- **Solution:** Provide one traceable workflow from visit preparation through reviewed evidence to official deliverables.
- **Lead engineer/site assessor:** Owns the visit, reviews all suggestions, and approves the schedule/report.
- **Firm owner/administrator:** Establishes the firm's workspace, manages member accounts/access, and can use engineering workflow features across the firm.
- **Product owner:** Makes product, architecture, security, and release decisions; not a customer application role.

## 1.3 Scope

| Capability | Requirement references |
|---|---|
| Firm workspace, member setup, authenticated firm-scoped access | FR1.1.1–FR1.1.4; BR-SVW-001–004 |
| Project/visit preparation and equipment information intake | FR2.1.1–FR2.1.4 |
| Evidence capture boundary, later upload, source/equipment association, and truthful state | FR3.1.1–FR3.1.6; BR-SVW-005–008 |
| Review and accept/change/reject suggestions; distinguish Not Observed from Missing | FR4.1.1–FR4.1.5; BR-SVW-009–010 |
| Schedule/report completion; separate review from official publication | FR5.1.1–FR5.1.4; BR-SVW-011–014 |
| Pilot measure event support | FR6.1.1–FR6.1.4 |

**Not included in the initial web build:** field-app implementation, multi-engineer collaboration, secondary engineering approvers, automatic AI conclusions, and production hosting/vendor commitments.

## 1.4 High-level navigation

```text
Aetos Flow web
├── Home / work overview
├── Projects
│   └── Project and site details
├── Site visits
│   ├── Prepare visit and equipment list
│   ├── Evidence and unresolved items
│   ├── Review suggestions and records
│   └── Schedule and report (In Review / Published)
└── Firm administration
    ├── Workspace
    └── Members and access
```

Navigation visibility is a usability aid only. Convex authorization decides access to every record and file. Default sort order and firm-wide versus assigned-work visibility are not yet settled.

## 1.5 Data ownership and source of truth

| Data | Authority | Notes |
|---|---|---|
| Customer identity | Selected authentication service (Convex Auth is planned) | Not configured; provider/configuration must be implemented and verified. |
| Firm membership and role | Convex application records | Must be checked server-side for every protected operation. |
| Project, visit, equipment, review decisions, deliverables | Convex application records | Preserve visit-specific snapshots and published history. |
| Evidence metadata and lifecycle | Convex application records | Link to firm, visit, capture source, and optional equipment/location. |
| Evidence bytes | Evidence storage service | Convex file storage is the documented initial direction; confirm limits and lifecycle before treating it as selected. |
| Unuploaded offline evidence | Field device, later client | Local-save status must not be confused with server upload. Durable mechanism/platform are TBD. |
| Pilot measures | Derived from product events plus engineer input as needed | Define event semantics and limitations before claiming automated measurement. |

## 1.6 Assumptions, constraints, and out of scope

**Assumptions:** one lead engineer owns each first-workflow visit; web handles preparation and review; the future field client shares identity, records, and Convex rules; project decisions/release approvals remain with the product owner.

**Constraints:** use the existing TypeScript/Next.js/Convex stack; keep shared rules and permissions in Convex; do not expose customer data before sign-in and firm checks; retain evidence provenance; require human review of suggestions; distinguish local save from server confirmation.

**Open before pilot:** identity details; evidence storage and offline recovery; privacy/legal/data retention; hosting and operational ownership; import/export formats; supported device/accessibility target; scale and performance envelope; publication correction/version policy.

## 1.7 Architecture drivers

1. Firm isolation and verified access (FR1.1.3–4; NFR-SEC-01–03).
2. Evidence durability and truthful state (FR3; NFR-UX-01; NFR-REL-01–03).
3. Human-controlled, attributable engineering decisions and official outputs (FR4–5; BR-SVW-007–014).

## 1.8 C4 Level 1 — system context

```mermaid
flowchart LR
  Eng[Lead mechanical engineer / site assessor]
  Admin[Firm owner / administrator]
  Aetos[Aetos Flow]
  Field[Planned field app]
  Files[Evidence file storage\nProvider TBD]
  Eng -->|Prepare, review, complete visit| Aetos
  Admin -->|Set up workspace and members| Aetos
  Eng -.->|Later: capture evidence offline| Field
  Field -.->|Later: shared identity and visit records| Aetos
  Aetos -.->|Authorized evidence file operations| Files
```

The field app and file-storage provider are planned/undecided and do not exist in the current repository.

## 1.9 Requirements and baseline trace

This design consumes requirements package `0.1.0-req.1`, recorded in the requirements change tracker. The design follows the brownfield baseline: existing Next.js/Convex foundation; sample dashboard only; empty schema; local-only operations. New design decisions are recorded in the design change tracker and traceability matrix.
