# 11. Assumptions, Constraints & Out of Scope

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

> **Part of:** [Aetos Flow — Site visit workflow enhancement spec](../../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)

## 11.1 Business Assumptions and Open Decisions

These assumptions are not confirmed product facts. Revisit them at the stated decision point.

| ID | Assumption / open decision | If it changes | Owner / decision point |
|---|---|---|---|
| ASM-001 | Implementation and maintenance support are not assigned. | Delivery scope, schedule, and operational ownership may change. | Product owner before committing to the build plan. |
| ASM-002 | Pilot firms and engineers are not identified. | Workflow and device assumptions may need rework. | Product owner before pilot validation. |
| ASM-003 | Release recipients and consultation arrangements are not identified. | Communication and feedback needs may change. | Product owner before external release. |
| ASM-004 | No on-call or customer-support owner exists today. | Pilot readiness is blocked until a responder is assigned. | Product owner before external customer use. |
| ASM-005 | The firm administrator oversees subscription matters, but the billing approach is open. | Workspace and admin requirements may change. | Product owner before billing design. |
| ASM-006 | MVP 1 payments are expected to be handled firm by firm outside Aetos Flow. | A later decision may change scope or add payment integration. | Product owner before billing design; no platform selected. |
| ASM-009 | Durable file storage is needed for evidence; the provider and architecture are not selected. | Evidence flow and portability may change. | Product owner and implementer before storage design. |
| ASM-011 | Pilot measures must be collected without unnecessary sensitive data. | Instrumentation may change based on privacy requirements. | Product owner with pilot engineers before pilot. |
| ASM-012 | Applicable laws, standards, data-location, retention, deletion, backup, and key-change obligations are unknown. | Data model, storage, deployment, and access may change. | Product owner before real customer or pilot data. |
| ASM-014 | Whether a second person must approve publication is not established. | Review and publication workflow may change. | Product owner before final state transitions are implemented. |
| ASM-015 | Evidence without a known equipment match remains visibly unresolved until a person associates it. | Association and reconciliation behavior may change after representative survey review. | Product owner and pilot engineers during requirements/design. |
| ASM-017 | Identity, firm authorization, and shared records precede customer-facing visit features. | Build sequence may change only if the security/data prerequisite remains satisfied. | Validate in the implementation plan. |

See the [consolidated assumption log](../analysis/assumption-log.md) for the complete source and resolution record.

## 11.2 Constraints

| Constraint type | Constraint | Impact |
|---|---|---|
| Product safety | Engineers review, accept, change, or reject system suggestions; AI does not make engineering conclusions on its own. | Requires visible human review and preserved evidence/source attribution. |
| Evidence integrity | Keep device-saved, queued, server-uploaded, processed, and reviewed states distinct; **Not Observed** is not missing. | Prevents false upload claims and unsupported survey conclusions. |
| Security | Do not expose customer records or files before customer identity, firm membership, and backend permissions are implemented and verified. | Authentication/authorization is a hard prerequisite for real data. |
| Architecture | Use the typed Convex API; keep shared business rules and access checks in the Convex backend. | Prevents client-side duplication and inconsistent access control. |
| Workflow scope | One lead engineer owns each first-workflow visit; no invited contributors. | Keeps the initial workflow focused and reviewable. |
| Data/legal | Laws, contractual duties, data residency, retention, and backup rules are not known yet. | Resolve before real customer or pilot evidence is used. |
| Operations | Product is local-only; hosting, monitoring, alerts, and support/on-call are not defined. | Define and verify operational readiness before external pilot. |
| Performance/accessibility | No response-time, availability, scale, accessibility, browser, or supported-device targets are approved. | Set targets with a chosen deployment and pilot-device matrix; do not claim guarantees. |

## 11.2a Solution Constraints

Implementation must preserve these project rules on every iteration:

| Constraint kind | Constraint | Rationale |
|---|---|---|
| required-pattern | Put shared data rules and permissions in Convex and use its generated typed API for application data. | Keep clients thin and access behavior consistent. |
| required-pattern | Read `apps/web/AGENTS.md` and its versioned Next.js instructions before changing web screens. | Follow the repository's framework-specific rules. |
| required-pattern | Use strict TypeScript and avoid `any` unless there is a clear reason. | Keep mistakes visible to the type checker. |
| required-pattern | Follow existing nearby error-handling patterns, `@/` imports, and component conventions. | Avoid unnecessary new conventions. |
| required-pattern | Never put passwords, access keys, or customer evidence in logs. | Protect credentials and customer information. |
| required-pattern | For meaningful code changes, run `npm run check` and exercise the changed workflow in a browser, including a relevant failure case. | Verify the product behavior and regression risk. |
| required-pattern | After publication, make changes on a separate branch and prepare them for review before they join the main app. | Keep changes reviewable and safe to integrate. |
| environment | Use the repository's documented Node 24 environment for code work. | The current local session was found on Node 22; the AI guide specifies Node 24. |

No additional project-specific forbidden library or performance budget is known at spec time.

## 11.3 Out of Scope

- Detailed home-screen layouts, visual styling, and interaction mockups — handled in the later detailed design work after this workflow definition.
- Implementing code in the requirements-writing step — handled after this spec is reviewed and the implementation work is authorized.
- Multiple contributors, other building disciplines, construction inspections, commissioning, or BIM/ERP integrations — outside the confirmed first-workflow boundary.
- Choosing a phone platform, file-storage vendor, exact offline recovery policy, equipment import format, or report/export format — these remain open for design.
- In-product payment processing for MVP 1 — separate firm-by-firm payment is the current assumption; confirm before considering integration.
- Customer support tooling, a second engineering reviewer, or a formal on-call rotation — not established for the first workflow.

The workflow requirements still include the planned field-app capture journey; this section only excludes implementing the mobile app as part of this requirements document or assuming it already exists.

## 11.4 Future Considerations

- Add invited visit contributors or multiple-person review if customer workflow evidence supports them.
- Define post-publication revision/versioning and retention once the legal and customer-data lifecycle requirements are known.
- Add subscription/payment integrations only after the MVP payment assumption is confirmed.
- Add monitoring, customer-support tooling, and service targets before an external deployment/pilot.
