# 9. Integration design

## 9.1 Integration inventory

| System/capability | Current status | Direction and protocol | Design purpose / decision |
|---|---|---|---|
| Convex | Active; currently health query only | Web/mobile clients use typed Convex client over Convex transport | Shared workflow and authorization boundary; domain schema/functions still to build. |
| Customer identity | Convex Auth planned, not configured | OIDC/JWT-compatible provider into Convex; client auth state to Convex | Provider unresolved. Convex Auth is beta and Next server support is developing; evaluate against hosted provider before implementation. |
| Evidence file storage | Not implemented | Client-authorized upload; backend records metadata and controls access | Prefer evaluating Convex File Storage first per PRD/build guide; final choice depends on file size/volume, offline behavior, download revocation, retention, and backup. |
| GitHub Actions | Active checks; no deployment | Repository push/review events | Runs project verification; does not deploy app. |
| Payment platform | Outside product for MVP 1 (assumption) | No integration | Firms expected to handle payment separately; no vendor or automation selected. |
| Email/customer support/analytics | Not active or selected | None | Do not add until product decisions define a need, data limits, and owner. |

## 9.2 Convex integration behavior

Convex functions are called directly through the generated typed API. The app displays loading, empty, success, and failure states. Transient network errors may retry safe reads; mutations require idempotency or conflict handling before automatic retry. Reconnection must not mark local evidence uploaded until finalization has confirmed server receipt.

## 9.3 Authentication integration behavior

Select one provider that supports the chosen Next.js client/server model and planned field client. Convex must validate issued JWTs and map authenticated subjects to firm memberships. Invitations, verified email/contact method, recovery, MFA needs, member deactivation, token expiry, and session revocation must be specified in the authentication increment. Do not add customer-data functions before the identity provider is active and authorization checks pass.

## 9.4 File storage integration behavior

Preferred initial evaluation: Convex File Storage. Its documented upload flow creates a short-lived upload URL, receives bytes, returns a storage ID, and then stores that ID with application metadata. Normal Convex `getUrl()` links are bearer-accessible; do not use them for evidence if access revocation is required. Use an authenticated download action within documented response limits, or choose a provider that supports short-lived signed downloads. Confirm max file size, quota, accepted types, abandoned-upload cleanup, interrupted-transfer recovery, metadata-finalization atomicity, retention, and backup before implementing. Sources: [Convex file-storage overview](https://docs.convex.dev/file-storage/overview), [upload API](https://docs.convex.dev/api/interfaces/server.StorageActionWriter).

## 9.5 Failure, retry, and operational behavior

- Keep the evidence item pending/failed if byte transfer or metadata finalization fails; allow safe resume without creating duplicate logical evidence.
- Treat a successful storage upload without a confirmed metadata record as an orphan-cleanup case; do not tell the engineer the item is safely attached to a visit.
- Do not automatically retry non-idempotent user actions such as publish. Return a conflict if the expected revision is stale.
- No webhook, email, payment, support, analytics, or AI integration is in the initial design unless a later approved requirement adds it.

**Trace:** FR3.1.1–6; FR6.1.4; NFR-REL-01–03; NFR-SEC-01–03; readiness conditions 1–3 and 6.
