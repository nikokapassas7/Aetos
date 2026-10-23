# Security design

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

## Security approach

Treat firm isolation and evidence privacy as release-blocking. Customer identity and membership must be established before any customer or survey record or file is available. Enforce authorization in Convex for every operation; client navigation or hidden UI is not an access control. The current repository has no configured customer authentication or firm authorization.

## Authentication and roles

Convex Auth is the planned sign-in direction in repository guidance, but it is not installed/configured and its supported integration must be verified when implementation begins. The first release needs an authenticated user identity and firm membership. Initial product roles are firm owner/administrator and lead engineer/site assessor. Detailed role permissions, account recovery, invitations, and whether one person can hold both roles remain design decisions.

| Role | Initial permission boundary |
|---|---|
| Firm owner/administrator | Set up a firm workspace and manage member accounts/access. Whether the role can view, export, delete, or alter engineering records is open; default to no technical approval authority. |
| Lead engineer/site assessor | Prepare assigned visit, capture/review evidence, complete schedule/report, and own technical review/publication. |

## Authorization and file access

- Derive actor identity from the authenticated backend context.
- Resolve firm membership server-side and verify firm ownership for every project, visit, equipment, evidence, suggestion, and deliverable operation.
- Reject missing, invalid, inactive, or cross-firm membership; do not reveal whether a foreign resource exists.
- Authorize file reads and writes through the backend/storage boundary; unguessable URLs alone are not sufficient authorization.
- Enforce one lead engineer per visit for the initial scope. Do not allow admin role alone to publish an engineering deliverable.
- Record who accepted/edited/rejected a suggestion and who published a deliverable, subject to the final audit design.

## Data protection and operational controls

Treat equipment records, site photos/notes, and reports as confidential customer data. Minimize collected data; avoid placing evidence, passwords, tokens, or access keys in logs. Use transport and storage protections supplied by selected providers, but exact encryption, key management, audit, retention, backup, and deletion requirements remain open. Identify applicable laws and customer obligations before real pilot/customer data is used. No security standard or formal compliance regime is confirmed.

## Security verification

Before release with customer data, test unauthenticated access, wrong-firm access, role boundaries, object/file access, and disabled membership using at least two isolated firms. Review that error responses do not disclose other-firm resources, and that upload retry and sign-out/local cleanup cannot silently lose pending evidence. Complete threat and privacy review after storage, auth, and deployment decisions are known.
