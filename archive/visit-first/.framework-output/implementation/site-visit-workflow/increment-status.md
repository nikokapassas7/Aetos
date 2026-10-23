# Increment status — Site visit workflow

> **Superseded 2026-10-23.** This visit-first plan was replaced by the 2026-10-20 rebaseline. The current tracker is [`rebaseline/increment-status.md`](rebaseline/increment-status.md). Kept for history only.

**Package:** 0.1.0-impl.1  
**Updated:** 2026-10-18

| ID      | Increment                                 | Status      | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------- | ----------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| INC-001 | Sign-in and firm access foundation        | in-progress | Clerk development sign-in is active; the product owner registered, signed in, and reached the protected workspace. Synthetic tests and the full project check pass. Production identity, account recovery, and external-customer readiness remain open. No survey-data functions are exposed.                                                                                                                                                                |
| INC-002 | Firm workspace and member administration  | in-progress | Owner workspace and Team Access page are deployed to the development app/backend. Convex supports member lists, invitations, acceptance, role changes, cancellation, and deactivation with server-side guards. Automated checks pass; real invitation email/acceptance and owner human-gate review remain.                                                                                                                                                   |
| INC-003 | Project, visit, and equipment preparation | in-progress | Owners/administrators can prepare and review all visits in their firm; engineers remain lead-only. Full `npm run check` passes: formatting, types, lint, zero high-severity production dependency findings, 21 synthetic tests, production build, and six browser tests. The development backend is synced and the signed-in owner Projects page was reviewed. The user still needs to try a representative equipment CSV before the full Human Gate closes. |
| INC-004 | Evidence upload and review                | in-progress | Storage approved: Convex File Storage with authenticated per-request downloads. Web upload, confirmation, review, association history, protected preview, and a daily 24-hour-grace cleanup for uniquely matched unreferenced uploads are implemented. Synthetic PNG upload/preview verified. Human review and browser interruption recovery remain open. |
| INC-005 | Suggestion review and engineer decisions  | in-progress | Started 2026-10-18 at the user's direction while INC-003/004 human checks remain open. Added source-linked unconfirmed suggestion and append-only engineer decision records, revision/idempotency guards, explicit Not Observed/Confirmed Missing states, and the lead-engineer review UI. Suggestions can only be added by an internal processor function; no AI service is connected. AI Gate is pending full checks; Human Gate still requires product-owner review. |
| INC-006 | Schedule, report, review, and publication | in-progress | Started 2026-10-18 at the user's direction while INC-003–005 remain in progress. Product decisions recorded: schedule and report publish together as one package; initial editable report is a plain DOCX draft based on the PRD table. Publication remains lead-approved and immutable; pilot sample alignment remains a human gate. |
| INC-007 | Work overview and pilot measures          | not-started | Depends on INC-001–006; KPI semantics require owner/pilot-engineer agreement.                                                                                                                                                                                                                                                                                                                                                                                |

## Status vocabulary

- not-started
- in-progress
- completed
- blocked
- on-hold

Only update an increment to completed after its AI Gate, Human Gate, and binary success criteria are satisfied.
