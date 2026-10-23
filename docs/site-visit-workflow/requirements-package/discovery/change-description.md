# Change description — MEP project delivery workspace

## Who

Mechanical, electrical, and plumbing (MEP) engineers, project managers, discipline leads, and firm administrators who coordinate design work across projects. The initial product owner is building alone and has first-hand experience with mechanical equipment evaluation on one data-center site and nine acquired telecom/data-center sites. A former employer, Quasar Consulting Group, is a potential future design partner; no discovery interview or endorsement has occurred.

## What

Rebaseline Aetos Flow from a site-visit-centered mechanical survey product into an MEP project delivery workspace. The center is a project-level, current, source-linked record of equipment and key design values, searchable and visible by building, room, system, and equipment. It should help engineers quickly answer “what are we using here?” while designing, show where each value came from and whether it is current/approved, preserve revisions and decisions, and show what project deliverables may be affected when a selection changes.

Add an engineering-native way for project managers and discipline leads to assign and review design work in context of stages, deliverables, systems, and equipment. Do not model this as a generic software issue tracker or Kanban board. Keep site visits as a supporting evidence and reconciliation workflow that can update proposed project records after human review. Package issue/transmittal (for example, permit or tender submissions with recipients, revision, date, and audit history) is a later capability, not the initial build.

## Why

The user's prior field evaluations involved consolidating photos, nameplates, and equipment lists; source schedules and drawings were often stale, and some room drawings existed only as posted sheets photographed on site. During design, a selected CRA unit changed repeatedly, and finding the current unit's key values meant searching through successive specification sheets. The intended product reduces this repeated search and rework by keeping the current approved answer and its sources in the project workspace while preserving history and accountable engineering decisions.

## Evidence and confidence

- First-hand evidence: two evaluation efforts only (one Kintrel data-center evaluation and a multi-site effort covering nine Rogers facilities after acquisition). This supports a concrete field-reconciliation problem, not market prevalence.
- First-hand design-workflow example: the user described repeatedly locating the latest CRA unit values after selection changes. This supports a product hypothesis, not validated firm-wide demand.
- Product direction confirmed in conversation: live project equipment/spec record is the lead capability; a visual room/system view is desirable; site reconciliation remains but is not the lead; MEP work assignment/review should be engineering-native; do not copy Jira's Kanban model; later package issue/transmittal is useful but out of current scope.
- Market and buyer assumptions remain unvalidated. Do not imply Quasar, WSP, or any other firm has endorsed or requested the product.

## Existing scope boundary

Keep the single-repo Next.js + Convex product and existing identity/data-access guardrails. Reuse project setup, equipment imports, evidence and review concepts, and deliverable state history where code supports them. The current implementation is not assumed to already provide the proposed design workspace, project-wide equipment register, design-stage workflow, or transmittals; discovery documents will distinguish current code from planned product behavior.
