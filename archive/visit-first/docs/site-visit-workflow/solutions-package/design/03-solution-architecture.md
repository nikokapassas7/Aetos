# 3. Solution architecture

## 3.1 Recommended architecture

Use the existing Next.js web app as the first user-facing client and Convex as the shared backend for identity, authorization, workflow rules, and durable records. Add a separate field client only in its approved later milestone. Clients consume the generated typed Convex API; access rules and engineering workflow rules are not duplicated in UI code. This is a cohesive client-and-shared-backend design, not a microservice system.

For evidence bytes, use Convex file storage as the preferred initial candidate because the PRD/build guide already name it. Before implementation, validate file size/volume, offline transfer behavior, authorization, retention, backup, and recovery. If those checks fail, select a different managed blob store and preserve the same server-authorized metadata boundary.

## 3.2 C4 Level 1 — system context

```mermaid
flowchart LR
  Eng[Lead mechanical engineer]
  Admin[Firm owner / administrator]
  ProductOwner[Product owner / technical decision-maker]
  Aetos[Aetos Flow\nWeb workflow + shared backend]
  Field[Planned field app\nplatform TBD]
  Pay[External firm-by-firm payment platform\nno integration planned for MVP 1]
  Eng -->|Prepare, review, publish visit| Aetos
  Admin -->|Manage firm workspace and members| Aetos
  ProductOwner -.->|Product and release decisions| Aetos
  Eng -.->|Later: capture offline evidence| Field
  Field -.->|Later: shared accounts and visit data| Aetos
```

External evidence storage is treated as a Convex capability in the initial recommendation; its final service boundary is still subject to the storage evaluation. Payment remains outside the product.

## 3.3 C4 Level 2 — containers

| Container | Technology/version | Responsibility | Data owned |
|---|---|---|---|
| Web workspace | Next.js 16.3.8 App Router, React 19.3.0, TypeScript 5.9.3 | Firm setup, visit preparation, evidence/recommendation review, schedule/report workflow | No authoritative customer data in browser; transient UI state only. |
| Shared application backend | Convex 1.46.0, TypeScript 5.9.3 | Customer identity integration, firm/visit authorization, shared workflow rules, persistent records, evidence metadata and authorized storage operations | Firm, membership, project, visit, equipment history/snapshot, evidence metadata, suggestions/decisions, deliverable versions, measurement events. |
| Evidence storage capability | Convex file storage (recommended candidate; limits and lifecycle to confirm) | Store evidence bytes and return them only after backend authorization | Photo/attachment bytes; business ownership and metadata remain in Convex records. |
| Field client (later) | Platform/framework/version undecided | Durable on-site capture and deferred evidence transfer | Local pending evidence until confirmed by the backend; then shared record/storage becomes authoritative. |

### Communication

1. Browser screens call generated Convex queries/mutations/actions over Convex's client transport. The backend derives caller identity and checks firm, membership, ownership, and operation permission before reading or writing protected data.
2. The later field client uses the same Convex functions and authorization. It persists unsent evidence locally and treats backend confirmation as the only uploaded state.
3. For evidence bytes, the client asks Convex for an authorized upload operation, transfers the bytes to the selected storage capability, then finalizes/records the result through Convex. Exact storage API and recovery behavior are detailed as a recommendation in API/integration design and remain gated by the provider evaluation.
4. A published schedule/report references an immutable content revision and its source record snapshot. Corrections create a new identifiable revision; they must not silently alter the prior official output.

## 3.4 C4 Level 3 — feature components

```mermaid
flowchart TB
  subgraph Web[Next.js 16.3.8 / React 19.3.0 web workspace]
    Nav[Workspace navigation]
    Overview[Work overview and project list]
    Prep[Visit preparation and equipment intake]
    Review[Evidence, gaps, and suggestion review]
    Deliver[Schedule/report review and publication]
    Admin[Workspace and member administration]
    Client[Typed Convex client and loading/error states]
    Nav --> Overview
    Nav --> Prep
    Nav --> Review
    Nav --> Deliver
    Nav --> Admin
    Overview --> Client
    Prep --> Client
    Review --> Client
    Deliver --> Client
    Admin --> Client
  end
  subgraph Backend[Convex 1.46.0 / TypeScript 5.9.3 domain modules]
    Identity[Identity and firm access]
    Projects[Projects and visits]
    Equip[Equipment and visit snapshots]
    Evidence[Evidence metadata and transfer state]
    Decisions[Suggestions and engineer decisions]
    Outputs[Deliverable revisions and publication]
    Metrics[Pilot measurement events]
    Files[(Evidence file storage capability)]
    Identity --> Projects
    Projects --> Equip
    Projects --> Evidence
    Evidence --> Decisions
    Equip --> Decisions
    Decisions --> Outputs
    Outputs --> Metrics
    Evidence --> Files
  end
  Client <-->|Typed Convex API| Identity
  Client <-->|Typed Convex API| Projects
  Client <-->|Typed Convex API| Equip
  Client <-->|Typed Convex API| Evidence
  Client <-->|Typed Convex API| Decisions
  Client <-->|Typed Convex API| Outputs
```

This is a logical component view. It does not require creating a package or a large directory hierarchy now. Implement each domain area in the narrowest existing route/component or Convex module, and extract shared structures only when the web and field clients actually need them.

## 3.5 Architectural principles

- **Backend is authoritative:** firm isolation, role checks, assignment, workflow transitions, and publication rules run in Convex.
- **Thin clients:** clients present the state and send requested actions; they do not decide authorization or silently reconcile data.
- **Evidence is attributable:** retain original evidence and source references for derived or changed equipment fields.
- **States are truthful:** local save, queue, server upload, processing, review, and publication each have distinct meaning.
- **Human judgment stays explicit:** the lead engineer accepts, changes, or rejects suggestions; “Not Observed” is distinct from “Missing.”
- **History is preserved:** repeat visits have distinct observation snapshots; published outputs are tied to a content revision.
- **One reviewable slice at a time:** web first; defer the mobile product and speculative infrastructure.

## 3.6 Deployment view

Current state is local development with a configured Convex development deployment when available. No production host or deployment pipeline exists. The target deployment should use a managed Next.js-capable web host and managed Convex deployment, with environments separated at minimum into development and production; add staging if a pilot needs it. Provider, region, custom-domain setup, and secret storage are open decisions. Do not expose production customer data in local or preview environments by default.

## 3.7 Trace and decision status

| Design element | Trace | Status |
|---|---|---|
| Shared Convex authorization and workflow authority | FR1.1.3–4; NFR-SEC-01–03; CON-003; baseline | Required design constraint |
| Web-first client, future field client | OV-SVW-01; FR2–5; baseline | Scope decision accepted in requirements |
| Convex file storage as first candidate | PRD §2.4 / build guide evidence-storage step; readiness condition 1 | Recommended; must validate and confirm before implementation |
| Immutable published revision | BR-SVW-011–014; readiness condition 4 | Required integrity behavior; revision UX and correction policy remain open |

No separate architecture decision record is issued for unresolved vendor choices. The recommendations and their status are kept here until decisions are approved.
