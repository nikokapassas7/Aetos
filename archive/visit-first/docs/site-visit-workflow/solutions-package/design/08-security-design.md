# 8. Security design

## 8.1 Security overview and gate

Customer authentication and firm authorization do not exist in the current application. The protected-data path must remain disabled until customer identity, firm membership, and server-side checks are implemented and tested. Every Convex query, mutation, action, export, and file retrieval must authorize the current caller. Client-side route guards improve navigation but never grant access.

Applicable laws, data classification, retention, residency, encryption commitments, and contractual obligations are still open. Complete that review before real customer/pilot evidence is stored (NFR-COMP-01).

## 8.2 Authentication

- **Identity:** Convex Auth is the planned option in repository guidance, but it is not installed or configured. Official Convex docs currently mark it beta and say Next.js server-side integrations are still under development. Before the auth increment, compare it with a hosted OpenID Connect provider using Next.js support, account recovery, MFA, account lifecycle, field-client support, privacy, and cost. No identity vendor is selected by this design.
- **Request identity:** Convex validates provider-issued identity tokens for each client connection/request. Domain functions obtain caller identity only from trusted Convex auth context, never from a `userId` argument.
- **Session/token handling:** Use the selected provider's supported secure session/token flow; no token in localStorage, logs, URLs, or analytics. Exact cookie/session lifetime and recovery rules depend on provider and remain to be defined.
- **Sign-out:** Clear authenticated client state and stop protected subscriptions. The later field app must additionally define what happens to unsynced local evidence before sign-out completes.

## 8.3 Authorization model

| Role | Allowed scope | Explicit limit |
|---|---|---|
| Firm owner/administrator | Create/manage own firm's workspace and member access; perform engineering workflow actions across the firm | No cross-firm access; delete/export rights remain separately undecided. |
| Lead engineer/site assessor | Prepare and work on visits assigned to that engineer within an authorized firm; review and publish those deliverables | No cross-firm access; no access to another member's visits. |
| Unauthenticated caller | Public sign-in/health-only surfaces | No customer record or file access. |

Backend authorization sequence: resolve authenticated identity → resolve active firm membership → validate action-specific role → load target record and derive owning firm → validate parent relationships and, for engineers, lead assignment → perform bounded read/write. Owners/administrators may access any record in their own firm; engineers may access only visits they lead. Each operation checks linked record relationships to prevent a valid record ID from bridging firms. Missing/ambiguous role rules deny access.

## 8.4 Data security and file handling

| Concern | Design requirement |
|---|---|
| Tenant isolation | Carry firm ownership in every customer record; derive it from the trusted parent; verify membership and assignment for each protected function. Test cross-firm and wrong-role requests. |
| File authorization | Storage IDs are references, not authorization. Check current access before issuing a download. Do not distribute permanent bearer URLs when access revocation is required. If Convex File Storage is chosen, its standard `getUrl()` is bearer-accessible; use an authenticated serving path within documented constraints or select expiring signed URLs. |
| Upload safety | Enforce configured size/type limits, ownership, and rate/abuse controls; validate metadata at finalization. Malware/content scanning and accepted formats require a threat/data review before pilot. |
| Transport/at-rest protection | Require HTTPS/TLS for deployed surfaces and verify provider encryption-at-rest and backup behavior before pilot. Exact service/provider and contractual claims remain open. |
| Data minimization | Collect only visit, equipment, evidence, identity, and pilot-event information necessary for workflow. Avoid personal data in photos/notes where possible; define classification and retention before live data. |
| Audit/provenance | Record actor, time, source evidence, decision, and published revision for meaningful changes. Set audit retention only after legal/data-lifecycle review. |
| Secrets | Keep deployment secrets in the chosen environment's secret manager; separate dev/preview/prod credentials; never commit or log passwords, keys, tokens, or customer evidence. |
| Browser defenses | Configure CSP and other security headers for the selected hosting/asset/auth flows; enforce HTTPS/HSTS in production. Final header policy is verified after auth and deployment are chosen. |

## 8.5 Threats and verification

Prioritize cross-tenant IDOR, non-lead engineer access, unauthorized file URL reuse, stale membership/session, forged upload finalization, duplicate/replayed commands, malicious uploads, XSS in notes/report content, and accidental data disclosure through logs/errors. Add access tests at the Convex boundary for signed-out, wrong-firm, engineer lead/non-lead, firm-wide owner/administrator access, membership revocation, and file retrieval. Test that errors do not reveal another firm's record existence.

**Trace:** FR1.1.1–4; FR3.1.3–5; FR4.1.4; FR5.1.2–4; BR-SVW-001–014; NFR-SEC-01–03; NFR-COMP-01; readiness conditions 2, 3, 4, and 6.
