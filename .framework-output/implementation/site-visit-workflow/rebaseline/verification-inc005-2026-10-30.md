# INC-005 verification — 2026-10-30

**State:** implemented; automated backend checks pass in a clean cloud working copy. Full `npm run check` on the developer machine, development deployment sync and the signed-in browser review are listed below with their actual status. Human gate pending.
**Source:** working tree on `codex/inc-001-project-register` (local checkpoint commit only; nothing pushed, merged or deployed).

## What was built

- `convex/schema.ts`
  - `projectReviewers`: named reviewers per project. Removal sets `active: false` with who/when; rows are never deleted.
  - `projectChangeProposals`: one proposed change to one equipment record. `kind` is `specification` (a typed spec value) or `register` (tag, discipline, type, description, building/area, room, system, location). Keeps value, units, cited source or import row, reason, proposer, the current value it was made against (`expectedApprovalId` or `expectedValue`), status, the reviewer's decision, any reviewer edit (`editedFrom`), and the revision/approval it produced.
  - `projectChangeEvents`: append-only log of every step (proposed, resubmitted, returned, rejected, withdrawn, approved, edited and approved).
  - `projectEquipmentEvents` gains a `change_approved` action and `proposalId`.
- `convex/access.ts`: the `review` permission now means **a named project reviewer**, whatever the firm role (decision 2026-10-28). A named reviewer also gets view/edit access to that project. This applies to spec approvals, change decisions and marking a source "available". Owners and administrators name reviewers and can name themselves.
- `convex/projectChanges.ts`
  - `propose`: source required; idempotent by client key; refuses a value equal to the current one.
  - `proposeFromImport`: for an import's linked rows, each mapped register field whose value differs from the record becomes a pending register proposal citing the import row. Re-running creates nothing new.
  - `decide`: reviewer only. Approve, edit-and-approve, reject, return. Approval refuses with `CONFLICT` if the record moved since the proposal; spec approvals need the same source evidence as INC-002 (revision, date, citation, checked available). Approval writes the new spec revision + approval (linked to the previous approval) or patches the register field and logs `change_approved`, all in one transaction.
  - `resubmit` (proposer, after a return or when stale; re-bases on the current value), `withdraw` (proposer).
  - `setReviewer` (owner/admin; target must be an active firm member).
  - `queue`: proposals with current vs proposed value, source detail, newer-source flag, import row, conflict flag and history; plus source review signals for approved values whose cited source has a newer revision (same title, later date) or failed its last check. Signals never change the value.
- UI
  - `/projects/[id]/changes`: project reviewers panel, approved values to re-check, propose a change (register field or spec value), and the queue (awaiting review / returned / decided) with side-by-side current and proposed values, source, reason, conflict banner, history, reviewer actions and proposer resubmit/withdraw.
  - Equipment register: "Change review" link. Specifications panel: proposals now go to change review (source required) and open proposals for the record are listed with the value they would replace. Earlier INC-002 drafts can still be approved there by a named reviewer.
  - Import history: "Send differences to change review" on imports with linked rows.
  - Room/system lookup (`convex/projectLookup.ts`): a pending spec proposal shows as Proposed beside the current value, as INC-002 drafts did.
- `sample-data/inc005-synthetic-schedule-rev1.csv` and `-rev2.csv`: synthetic schedule where rev 2 moves AHU-05 to Plant Room 3 and FCU-05 to "Chilled water loop 2" (map Asset ID as Source ID).

## Cloud checks (2026-10-30)

- `npx vitest run --config vitest.config.mts tests/convex/project-changes.test.ts`: 7 tests pass: pending leaves current unchanged and approval chains to the previous approval; only a named reviewer decides (proposer, un-named owner, other firm refused; engineers can't name reviewers; removal revokes; owner can name themself); concurrent proposals surface a conflict until the proposer rebases; reject/return/resubmit/withdraw/edit recorded in order; source required and checked source needed for approval, idempotent replay; newer source revision is a signal only; import differences become register proposals and change the record only on approval; the lookup shows a pending proposal beside the current value.
- Full backend suite: 11 files, **73 tests pass** (66 existing + 7 new). `tests/convex/project-specifications.test.ts` now names the owner as project reviewer in its fixture, because approval authority moved to named reviewers.
- `npm run format:check`, `npm run typecheck`, `npm run lint`: pass.
- `npm run build:web` with placeholder Clerk/Convex values: succeeds, route `/projects/[projectId]/changes` built.
- `tests/e2e/project-changes.spec.ts` (signed-out redirect) added; the browser suite needs the Mac's Clerk configuration, so it was not run in the cloud.
- `convex/_generated/api.d.ts` updated by hand for the new module; `npx convex dev --once` on the Mac regenerates it.

## Not yet verified

- Signed-in browser walkthrough of the change review page (needs the Mac's sign-in).
- Human gate items in [INC-005](INC-005.md).

## Product rules (accepted 2026-10-30)

1. Only a named project reviewer approves, including for firm owners. A project with no named reviewer cannot approve anything until an owner or admin names one.
2. A reviewer may approve their own proposal. Separation of duties is not enforced.
3. "Newer source" means another project source with the same title (case and spacing ignored) and a later date. Nothing is fetched or compared automatically.
4. Register fields (room, system, etc.) change only through an approved proposal, citing a project source or an import row.

## Developer machine run (2026-10-30)

Run on Niko's Mac in `/Users/niko/Developer/Aetos`, branch `codex/inc-001-project-register`, HEAD `ef3b07e` with the INC-005 changes uncommitted. No code changes were needed.

- `npx convex dev --once` against the development deployment (`admired-dachshund-55`): succeeded. Added indexes for `projectChangeEvents` (by_proposal), `projectChangeProposals` (by_equipment, by_import_row, by_project_and_key, by_project_and_status) and `projectReviewers` (by_project, by_project_and_subject). "Convex functions ready". `convex/_generated` regenerated with no diff against the hand-updated `api.d.ts`.
- `npm run check` exited 0:
  - format:check: passed (all matched files use Prettier code style).
  - typecheck (web, convex, tests): passed.
  - lint (web, backend): passed.
  - audit:prod: passed, 0 vulnerabilities.
  - test:convex: passed, 11 files, 73/73 tests.
  - build:web (`next build`): passed; `/projects/[projectId]/changes` route built.
  - test:e2e (Playwright, chromium): passed, 12/12 tests, including "change review requires sign-in".
- Signed-in browser walkthrough of the change review page: not run (no dev server on localhost:3000). Still listed under "Not yet verified".

## Human gate (2026-10-30)

Product owner approved INC-005 and everything listed above, including the scope additions (register-field proposals, named project reviewer role) and the product rules, in the project thread: "nice proceed i approve everything". No signed-in browser walkthrough was recorded before approval.
