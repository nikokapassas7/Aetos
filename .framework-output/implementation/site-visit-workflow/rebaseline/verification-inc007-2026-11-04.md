# INC-007 verification — 2026-11-04

**State:** implemented and checked on the developer Mac. Human gate pending (template realism, readability without Kanban, visibility of owner/reviewer/due date).
**Source:** working tree on `codex/inc-001-project-register`, local checkpoint commit only; nothing pushed, merged or deployed.

## What was built

- `convex/schema.ts`: `projectStageTemplates` (firm templates, one row per version, never edited), `projectStages` (project copy with the template ref and version it came from), `projectDeliverableEvents` (append-only history), and new optional fields on `projectDeliverables` (stage, reviewer, due date, work status) with firm/owner and firm/reviewer indexes.
- `convex/projectDelivery.ts`
  - `templates` lists two editable starters (mechanical, electrical) plus the firm's latest template versions; `saveTemplate` (owner/admin) adds a new version, never edits one.
  - `instantiate` copies a template into a project as stages and deliverables.
  - `addStage`, `renameStage`; `convex/projectImpact.ts` `createDeliverable` now takes stage, reviewer and due date.
  - `assign` changes owner, reviewer, due date or stage; named people must be able to open the project; each change is logged with the old and new value and optional reason; an accepted output is closed to reassignment.
  - `setWorkStatus` (owner, reviewer-role or firm authority): not started / in progress.
  - `matrix` (stage → deliverables with owner, reviewer, due date, overdue flag, unanswered change impacts, "needs reassignment" when a named person lost access), `history`, and `myWork` (the signed-in person's owned or reviewed deliverables across the firm, dropping projects they can no longer open).
- UI: `/projects/[id]/delivery` stage view with template picker, add stage/deliverable, owner/reviewer/due controls; `/work` "My work" grouped by project and stage (sidebar link); register header links to both.

## Checks (2026-11-04)

- `tests/convex/project-delivery.test.ts`: 4 tests pass (template to matrix and project-specific edits; template versioning and project isolation; assignment history, validation, authority and closed-after-acceptance; my-work grouping, access loss and deactivated member).
- Full `npm run check` on the Mac exited 0: **83 backend tests**, build, **15 browser tests**. `npx convex dev --once` synced new tables and indexes.
- Signed-in browser walkthrough: not run.

## Decisions made while building

1. Starter templates are code constants; firms can save their own versions. No universal taxonomy is forced.
2. "Reviewer" on a deliverable is the person who reviews that output (INC-008), separate from the named project reviewer who approves technical values.
3. Any project member with edit access may assign work; there is no separate project-manager role yet.
4. Dates are plain `YYYY-MM-DD`; "overdue" is computed against the viewer's date.

## Human gate (not yet done)

See [INC-007](INC-007.md).
