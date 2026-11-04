# INC-008 verification — 2026-11-04

**State:** implemented and checked on the developer Mac. Human gate pending (readiness rules, accepted-vs-draft clarity, returned-work context).
**Source:** working tree on `codex/inc-001-project-register`, local checkpoint commit only; nothing pushed, merged or deployed.

## What was built

- `convex/schema.ts`: `projectDeliverableSubmissions` (one row per submitted revision), `projectDeliverableDependencies`, `projectDeliverableBlockers`, `required` flag on deliverables, new event actions.
- `convex/projectReview.ts`
  - `submit`: owner or authority submits a revision label and document/sheet reference; requires an assigned reviewer; `expectedSeq` makes a stale view a CONFLICT; refused while a revision waits or after acceptance.
  - `decide`: only the assigned reviewer accepts or returns; the submitter can't review their own revision; a return needs a comment; a decided revision can't be decided again; accepting supersedes an earlier accepted revision, which stays inspectable.
  - `startRevision`: reopens accepted work with a reason without touching the accepted revision.
  - `addDependency` / `removeDependency` with cycle prevention (`DEPENDENCY_CYCLE`), `raiseBlocker` / `resolveBlocker` (resolution required), `setRequired`.
  - `forDeliverable` and `readiness`: per stage, state is `ready` only when at least one required deliverable exists and every one is accepted with no overdue date, open blocker, unaccepted dependency, unanswered change impact (INC-006), missing assignment or lost-access owner/reviewer; otherwise `blocked`, `overdue` or `incomplete`; no required deliverables is `not_configured`. Each reason is listed.
- UI on `/projects/[id]/delivery`: Stage readiness panel with reasons, and per deliverable a review panel (revision history with comments, submit, accept/return, new revision, dependencies, blockers, required toggle).

## Checks (2026-11-04)

- `tests/convex/project-review.test.ts`: 4 tests pass (submit/return/resubmit/accept with history, reviewer and conflict rules; submit prerequisites; dependency loops and blockers; readiness never green until all gates clear, including change impacts and optional work).
- Full `npm run check` on the Mac exited 0: **87 backend tests**, build, 15 browser tests. Dev backend synced.
- Signed-in browser walkthrough: not run.

## Decisions made while building

1. Output review is by the deliverable's assigned reviewer, not the named technical project reviewer, and self-review is refused (unlike change review, where it is allowed for now).
2. The "document" is a typed reference (sheet or file name), not an uploaded file; no file storage in this increment.
3. Readiness uses only the gates above; due dates are compared with the viewer's date.

## Human gate (not yet done)

See [INC-008](INC-008.md).
