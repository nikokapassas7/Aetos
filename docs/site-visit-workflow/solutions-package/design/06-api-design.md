# 6. API design

## 6.1 API shape and security

There is no public REST API in the current project. The proposed application contract is the generated typed Convex API (queries, mutations, and narrowly scoped actions) consumed by the web client and later field client. Do not add `/api/v1` routes or an API gateway unless an actual external integration requires one. Function names and argument/return validators evolve with the source and generated client; breaking changes must be coordinated with all deployed clients.

Every protected call derives the caller from the authenticated Convex context and verifies firm membership, role, assigned visit, and requested action. A `firmId`, `visitId`, `storageId`, or role supplied by the client is only a selector, never proof of access.

## 6.2 Common contract conventions

- Inputs and results use generated Convex IDs and explicit validators; timestamps are UTC Unix milliseconds in the Convex contract and displayed in the user's locale.
- List queries are firm-scoped and cursor-paginated when volume requires it; no query collects an unbounded customer dataset.
- Mutations return the created/updated record ID and authoritative state, not a client-predicted state.
- Domain errors use stable codes: `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_FAILED`, `INVALID_TRANSITION`, `CONFLICT`, `UPLOAD_PENDING`, `STORAGE_UNAVAILABLE`, and `INTERNAL`. `NOT_FOUND` and `FORBIDDEN` must not leak another firm's record existence.
- Mutation errors are recoverable in the client only when the operation can safely be retried. Use idempotency keys for file finalization and duplicate-sensitive commands.

## 6.3 Proposed function contract catalogue

These are design-level operations, not current exported functions. Exact argument fields and user-facing validation messages are finalized with implementation increments.

| Domain / operation | Function type | Required authorization | Input → result | Key errors / trace |
|---|---|---|---|---|
| `firms.createWorkspace` | Mutation | Authenticated customer; initial workspace-claim policy must prevent unauthorized duplicate/claim flows | Firm display details → firm ID and owner membership | `UNAUTHENTICATED`, `VALIDATION_FAILED`, `CONFLICT`; FR1.1.1 |
| `members.list / members.setAccess` | Query / mutation | Owner/admin of the same firm; member permissions are server-checked | Firm ID; member identity/access state → member list or authoritative membership | `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_FAILED`; FR1.1.2 |
| `projects.list / projects.create / projects.get` | Query / mutation | Firm membership plus project permission | Filter/cursor or project details → scoped project records | `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`; FR2.1.1 |
| `visits.list / visits.create / visits.get / visits.updatePreparation` | Query / mutation | Firm membership; lead assignment for visit changes | Project/visit details → visit record with lead and readiness | `FORBIDDEN`, `VALIDATION_FAILED`, `CONFLICT`; FR2.1.1–4 |
| `equipment.previewImport / equipment.commitImport` | Action or mutation (implementation decision) | Authorized lead on target visit | Parsed candidate rows plus confirmation token → row-level validation result and persisted visit equipment snapshot IDs | `VALIDATION_FAILED`, `CONFLICT`; no silent row loss; FR2.1.2–3 |
| `evidence.beginUpload / evidence.finalizeUpload / evidence.list` | Mutation / mutation / query | Authorized lead for visit; firm and visit association is derived/verified on server | Evidence metadata and idempotency key; storage receipt → evidence ID and authoritative lifecycle state | `FORBIDDEN`, `VALIDATION_FAILED`, `UPLOAD_PENDING`, `STORAGE_UNAVAILABLE`; FR3.1.1–6, BR-SVW-005–008 |
| `evidence.authorizedDownload` | Query or HTTP action, depending on storage choice | Revalidate current access before issuing/streaming file | Evidence ID → authorized short-lived locator or bytes | `FORBIDDEN`, `NOT_FOUND`; prevent bearer link reuse where access revocation matters; NFR-SEC-01–03 |
| `suggestions.list / suggestions.decide` | Query / mutation | Assigned lead for visit | Evidence-linked suggestion ID and accept/change/reject decision → recorded decision and resulting value | `FORBIDDEN`, `VALIDATION_FAILED`, `CONFLICT`; FR4.1.1–5, BR-SVW-009–010 |
| `deliverables.saveDraft / deliverables.submitForReview / deliverables.publish` | Mutations | Assigned lead; publish requires valid review state and expected revision | Typed schedule/report content and expected revision → new draft/review/published revision | `FORBIDDEN`, `VALIDATION_FAILED`, `INVALID_TRANSITION`, `CONFLICT`; FR5.1.1–4, BR-SVW-011–014 |
| `measurements.recordOutcome / upload-attempt events` | Mutation / backend event | Authorized workflow event; upload attempt created by server-issued upload operation | Minimal event facts → accepted event ID | `FORBIDDEN`, `VALIDATION_FAILED`; success is recorded only by backend finalization, not asserted by client; FR6.1.1–4 and privacy constraints |

## 6.4 Evidence transfer contract

1. An authenticated lead requests upload authorization for a visit/evidence item; Convex validates membership, assignment, size/type policy, and pending item identity.
2. Client transfers bytes to the chosen storage service and receives a storage receipt/ID.
3. Client finalizes through an idempotent Convex mutation. The backend validates the receipt, binds storage metadata to the authorized firm/visit, and returns `serverUploaded` only after confirmation.
4. A failure at any step leaves a visible pending/failed state; retry uses the same logical evidence identity and cannot create a duplicate evidence item.
5. A download operation checks access at the time of retrieval. Do not return permanent bearer URLs when the product needs access revocation. Convex storage's normal `getUrl()` URL is bearer-accessible; if Convex storage is selected, use an authenticated delivery approach within its documented limits or choose a store with expiring signed downloads.

Convex's official documentation describes `generateUploadUrl()` and a storage ID returned after upload, and warns that `getUrl()` links are bearer-accessible. See [Convex file storage](https://docs.convex.dev/file-storage/overview) and [upload URL API](https://docs.convex.dev/api/interfaces/server.StorageActionWriter).

## 6.5 Authentication dependency

Convex Auth is the project's planned option, but official Convex documentation currently labels it beta and says Next.js server-component/API/middleware support is under active development. This design therefore does not silently lock it as a final choice: evaluate a client-only Convex Auth integration against a hosted OpenID Connect provider before the authentication increment, considering account recovery, security features, Next.js compatibility, firm membership, and vendor cost. Regardless of provider, Convex validates the JWT identity and enforces authorization in every protected function. See [Convex Auth status](https://docs.convex.dev/auth/convex-auth) and [Convex authentication overview](https://docs.convex.dev/auth/overview).
