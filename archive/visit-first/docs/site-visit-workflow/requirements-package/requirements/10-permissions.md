# 9. Permissions & Access Control

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

> **Part of:** [Aetos Flow — Site visit workflow enhancement spec](../../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)

Customer authentication and firm authorization are implemented in the development environment. Before external customer use, verify production identity, account recovery, and the access controls in this section. Entries marked **TBD / deny by default** still need a product decision before the relevant capability is enabled.

## 9.1 User Roles

| Role | Description | User count |
|---|---|---|
| Firm owner/administrator | Establishes the firm's workspace and manages member accounts and access; oversees subscription matters; may perform all engineering workflow operations across the firm for oversight and testing. | Not estimated |
| Lead mechanical engineer / site assessor | Prepares, owns, captures evidence for, reviews, and completes a site visit. One lead works alone on each first-workflow visit. | Not estimated |

The product owner is the product, technical, security, and release decision-maker but is not a customer application role by default. Internal support and a second engineering reviewer are not defined roles in the first workflow.

## 9.2 Permission Matrix

Legend: **Yes** = confirmed capability; **No** = not granted in this first workflow; **TBD / deny by default** = do not enable until product access is decided.

| Action | Firm owner/administrator | Lead engineer |
|---|:---:|:---:|
| Create/manage own firm's workspace | Yes | No |
| Manage member accounts and access for own firm | Yes | No |
| Read/change another firm's workspace or data | No | No |
| Create/prepare a visit for an authorized firm project | Yes, anywhere in own firm | Yes, for own visit |
| Read or change a visit | Yes, anywhere in own firm | Yes, only when lead |
| Import/reconcile equipment for a visit | Yes, anywhere in own firm | Yes, only when lead |
| Capture and associate evidence for a visit | Yes, anywhere in own firm | Yes, only when lead |
| Review evidence and accept/change/reject suggestions | Yes, anywhere in own firm | Yes, only when lead |
| Complete and review a schedule/report | Yes, anywhere in own firm | Yes, only when lead |
| Approve and publish the schedule/report | Yes, anywhere in own firm | Yes, only when lead |
| Delete evidence, records, or published deliverables | TBD / deny by default | TBD / deny by default |
| Export/download customer records or evidence | TBD / deny by default | TBD / deny by default |

Owner and administrator engineering access is firm-wide, but never cross-firm. Engineers may create and work only on visits they lead; they cannot read other engineers' visits or manage firm membership. Record deletion and customer-data export permissions remain open for both roles.

## 9.3 Data Access Rules

- Authenticate the customer and verify firm membership and the required permission in Convex before returning, changing, or providing file access to customer data.
- Enforce firm boundaries on every query, mutation, action, export, and evidence-file access path; a client-side filter is not sufficient.
- Use least privilege for unspecified role/entity pairs. Firm owners and administrators have firm-wide engineering workflow access by product decision; engineers are limited to visits they lead.
- Store and process evidence only in the context of an authorized firm and visit; preserve source attribution and the engineer's review decision.
- Do not provide an unauthenticated support or service-account role; no such role or support tooling is currently defined.
- Do not enable delete/export permissions until retention, privacy, and customer access requirements are decided.

## 9.4 Enforcement and Open Access Decisions

The shared Convex backend is the authority for access checks. The web client and planned field client must use the generated typed Convex API rather than implementing independent permission rules. Customer sign-in provider and account recovery for production, deletion/export rights, and support access remain open. Until resolved, deny the unspecified operation and do not expose customer data.
