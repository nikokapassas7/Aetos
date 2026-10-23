# Design package scope — Site visit workflow

**Requirements version consumed:** `0.1.0-req.1`  
**Architecture baseline:** `docs/site-visit-workflow/solutions-package/discovery/architecture-baseline.md` (confirmed by the user on 2026-10-15)  
**Design package output:** `.framework-output/design/site-visit-workflow/site-visit-workflow-design.md`  
**Section files:** `docs/site-visit-workflow/solutions-package/design/`

## Composition

Use the AIDE full design-package structure (`greenfield-design-package.yaml`) for this separate design-stage artifact, while preserving the project's brownfield flow and the confirmed existing-architecture baseline. The brownfield enhancement composition is a single combined requirements/design/plan document; it was used to author the requirements package and is not reused as this separate design artifact. This package deepens the design direction and carries forward unresolved choices without changing the accepted requirements.

## Gated design blocks

| Block | Scope | Decision and basis |
|---|---|---|
| Solution overview | IN | Required framing, C4 context, drivers, and requirement version trace. |
| Technology stack | IN | Pin the existing stack and identify proposed additions separately from confirmed choices. |
| Solution architecture | IN | UI + Convex shared-backend workflow; C4 context/container/component views. |
| Frontend design | IN | Feature adds web workflow screens; target platform is web. The field app remains a later milestone and platform is TBD. |
| Backend design | IN | Feature requires Convex domain records, workflow rules, and server-enforced access checks. |
| API design | IN | Web and later field client require typed Convex query/mutation/action contracts. |
| Database design | IN | Requirements introduce persistent firm/project/visit/equipment/evidence/deliverable data. |
| Security design | IN | Always required; customer identity and a new protected-data boundary are central. |
| Integration design | IN | Convex is current; authentication and evidence-file storage are design dependencies; selected file provider remains open. |
| Workflow/business-rules design | IN | Complex multi-step workflow with offline transfer, human review, and publication state. |
| Dashboard/reporting design | IN | The feature includes a work overview, evidence coverage/review, and schedule/report outputs. |
| UX design | IN | Web interface is required; include accessibility and evidence-state clarity; no final design system target is assumed. |
| Deployment/DevOps | IN | Design must state current local-only baseline and pilot deployment prerequisites. |
| Observability/operations | IN | Upload reliability and customer-data safety require operational signals; external pilot setup remains open. |
| Testing strategy | IN | Protect authorization, evidence lifecycle, workflow transitions, and browser journeys. |
| Technical NFRs | IN | Translate security, offline reliability, performance, scale, accessibility, and operations gates. |
| Risk assessment | IN | Include due to identified privacy, cross-firm access, offline evidence loss, and publication integrity risks; this is a feature-specific design choice, not a claim that project policy requires it. |
| Design glossary/acronyms | IN | Clarify domain states and abbreviations used across technical sections. |
| Shared glossary | IN | Required composition block; keep it short and reuse the agreed product terms. |
| Traceability | IN | Required; map design decisions to requirements and baseline evidence. |
| Change log | IN | Required; design version and tracked decisions. |
| Cross-cutting affects-repos | N/A | Single source repo is selected; no cross-cutting multi-repository feature. |
| ADR files | None planned initially | No vendor, identity provider, hosting service, or persistence implementation choice is confirmed. Significant final choices will be captured when they are selected; the shared knowledge-base repo is outside the writable workspace. |

## Explicit boundary

The design covers the web workflow and shared backend contract needed for the first reviewable implementation slice. It does not design a full mobile app or commit to a field-app platform. It does not enable real customer data until the security and privacy gates are satisfied. The design may recommend choices, but unresolved product/vendor decisions remain clearly labeled for later approval.
