# API design

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

## API approach

This feature targets the existing typed Convex application API for internal web and planned field clients. It does not define public REST endpoints. The existing `convex/health.ts` status query is an operational health check, not the site-visit product API. No customer-data query or mutation is safe to expose until sign-in identity and firm authorization are implemented.

## Contract principles

- Define Convex queries, mutations, and actions by product domain and validate all inputs and outputs with the repository's typed Convex conventions.
- Derive the acting user from the authenticated request; never accept a client-supplied user or firm identifier as proof of access.
- Enforce firm membership and resource ownership in backend functions on every read and write.
- Keep clients thin: web and field clients call the same shared business rules.
- Use signed/authorized file operations only after a storage choice is made. A successful local save is not a server upload acknowledgment.
- Make retries safe for evidence upload and other operations that may be repeated after network failure.

## Planned API domains (not endpoint commitments)

| Domain | Required operations | Authorization boundary | Requirement references |
|---|---|---|---|
| Firm and membership | Establish workspace; manage membership/access | Authenticated firm owner/admin; detailed role model TBD | FR1; AC-SVW-001–003 |
| Project and visit | Create/select project, prepare visit, assign one lead, transition workflow state | Firm member with applicable permission; visit must belong to same firm | FR2, FR5; AC-SVW-004–007, 021–024 |
| Equipment and import | Maintain equipment baseline and validate import rows | Authorized firm member; exact import format TBD | FR2; AC-SVW-005–007 |
| Evidence | Create metadata, request upload, acknowledge upload, retry idempotently, read status | Same-firm authorized user; attachment storage checks also server-enforced | FR3; AC-SVW-008–014, 027 |
| Review and suggestions | List evidence-backed suggestions; record accept/edit/reject action | Lead engineer or future explicitly authorized reviewer | FR4; AC-SVW-015–020, 026 |
| Deliverables and publication | Build schedule/report, enter review, publish approved version | Engineer controls technical approval; publication transition rules TBD | FR5; AC-SVW-021–025 |
| Pilot measures | Record/derive agreed workflow measures | Minimize identifiable data; access and collection details TBD | FR6; AC-SVW-026–027 |

## Error and lifecycle behavior

The precise error envelope is implementation-specific to Convex and should follow the repository's existing conventions. The client must be able to distinguish unauthenticated, unauthorized/cross-firm, invalid input, missing resource, state conflict, and transient upload/processing failure. Never return an unauthorized resource in an error payload. Retryable operations must not create duplicate evidence or silently overwrite prior engineer decisions.

## Open API design decisions

Detailed function names/arguments/returns, pagination, rate limits, upload URL lifecycle, idempotency key format, event delivery, and exact error representation are deferred to the design/implementation package after auth and evidence-storage choices are confirmed.
