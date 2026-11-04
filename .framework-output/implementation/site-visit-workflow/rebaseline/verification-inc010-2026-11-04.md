# INC-010 verification — 2026-11-04

**State:** implemented and checked on the developer Mac. Human gate pending (package contents match what a PM would send, the manual log captures the firm's required evidence, no external sending).
**Source:** working tree on `codex/inc-001-project-register`, local checkpoint commit only; nothing pushed, merged or deployed.

## Plan step 1 (confirm manual logging is sufficient)

Decided by the builder under the product owner's standing instruction to make routine decisions: manual logging only. Fields: recipient name, organisation, optional contact; method (email, portal, post, by hand, other); sent date/time; purpose; optional reference (message ID, tracking); who logged it and when; later events for receipt confirmed, delivery failed or a note. Records are append-only and kept; no retention or deletion feature. Please confirm or change at the human gate.

## What was built

- `convex/schema.ts`: `projectIssuePackages` (numbered, immutable snapshot, optional reissue link and override reason), `projectIssueItems` (exact accepted submission, revision label, document reference, flags), `projectTransmittals`, `projectTransmittalEvents`.
- `convex/projectTransmittals.ts`
  - `assemble`: snapshots the newest accepted revision of each chosen deliverable. Work that is not accepted, has an open blocker or an unanswered change impact needs an override reason; otherwise `OVERRIDE_REQUIRED`. Only a named project reviewer or firm owner/administrator may assemble, log or reissue.
  - `reissue`: new package (new number) for the same deliverables at their now-accepted revisions, with a reason; the original and its transmittals are untouched and marked "reissued later".
  - `logTransmittal`, `addTransmittalEvent`, `packages`.
- UI: `/projects/[id]/issues` (assemble with visible flags, package list, log a transmittal, record receipt, reissue) and a register header link. The page states that nothing is sent by the system.

## Checks (2026-11-04)

- `tests/convex/project-transmittals.test.ts`: 4 tests pass (snapshot unaffected by later revisions; override rules; authorisation; transmittal, receipt events and reissue history).
- Full `npm run check` on the Mac exited 0: **96 backend tests**, build, **17 browser tests**. Dev backend synced.
- Signed-in browser walkthrough: not run.

## Human gate (not yet done)

See [INC-010](INC-010.md).
