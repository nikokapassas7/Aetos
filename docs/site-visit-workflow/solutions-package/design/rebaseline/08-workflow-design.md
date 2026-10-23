# Workflow and business-rule design

## Project equipment and specification lifecycle

`draft/incomplete → proposed/unverified → in_review → current/approved → superseded`

Alternative outcomes: `rejected`, `withdrawn`, `needs_clarification`, `stale_needs_review`. Current status is not inferred by newest timestamp. An accepted revision becomes current through one atomic domain mutation; prior accepted revision remains read-only and superseded.

## Change review

1. Proposer selects fields/selection and records reason + source.
2. Backend snapshots current revision and validates proposer permissions.
3. Reviewer sees current and proposed values, units, source revision, and affected context.
4. Reviewer approves, edits then approves, rejects, or returns for clarification.
5. Backend checks expected revision to prevent concurrent stale approvals.
6. Accepted value is promoted; affected deliverables are listed as potential impacts.
7. Deliverable owners record updated / not affected / clarification needed, with reason and history.

## Import and source updates

- Parse/preview before commit. Preserve raw source bytes or original import artifact and row data.
- Resolve match based on stable source IDs or explicit human selection; tag equality alone does not merge.
- A newer document revision flags candidate values for source review; it does not update current values automatically.
- Unit mismatch or unrecognized value is retained as raw text and flagged, not silently converted.
- Inaccessible links retain citation metadata but display unavailable status; approved value history remains intact.

## Design-stage workflow (P2)

- Firm template seeds stages/deliverables; project instance can override without changing prior project outputs.
- Deliverable can be `not_started`, `in_progress`, `submitted`, `in_review`, `accepted`, `returned`, `blocked`, or `superseded`.
- Assignment records owner, reviewer, due date, context links, and history. Reviewer acceptance is tied to a specific output revision.
- A subsequent edit creates a new submitted revision and does not alter the accepted one.
- Readiness is derived from configured required deliverables, review states, unresolved blockers, and impact dispositions; project manager can see why a stage is not ready.
- Assignment does not include budgets, time tracking, or firm-wide staffing in P2.

## Site visit flow (P3)

Visit → capture/associate evidence → compare to project value → create discrepancy proposal → human review → accepted revision or documented rejection. Preserve raw evidence, visit ID, uploader, association history, and source. “Not observed” and “confirmed missing” remain separate states.

## Transmittal (P4)

Approved package snapshot → record recipient/method/date → delivery receipt or manual confirmation → reissue as a new immutable event. Implement only after approval policy, signature/receipt requirements, and retention are agreed.
