# INC-003 verification — 2026-10-28

**State:** completed 2026-10-30 (product-owner review closed); implemented; automated backend checks pass in a clean cloud working copy. Development deployment, full `npm run check` on the developer machine and the signed-in browser review are listed below with their actual status. Human gate pending.
**Source:** working tree on `codex/inc-001-project-register` (local checkpoint commit only; nothing pushed, merged or deployed).

## What was built

- `convex/csv.ts` — the CSV parser moved out of `convex/preparation.ts` unchanged (same 1 MB / 500-row limits and messages) so both imports share it. Visit import behaviour is unchanged.
- `convex/projectImport.ts`
  - `preview` (query, project edit access): parses the file, validates the column mapping, and classifies every row before anything is written:
    - **new** — no existing record shares its tag;
    - **ambiguous** — one or more existing project records share the tag (any room). Never merged automatically;
    - **match** — the mapped *Source ID* column equals a source ID from an earlier import into this project (deterministic). Field differences are listed but not applied to the record;
    - **already imported** — the exact same raw row (headers and values) was imported into this project before. It is recognised, not duplicated;
    - **invalid** — row-level errors (no type or description, over-length fields, repeated source ID, or repeated tag + area + room in the same file).
    Same tag in different rooms within one file is allowed and creates separate records.
  - `commit` (mutation): requires an idempotency key; a repeated key returns the first result (`replayed: true`) without writing. File-level errors reject the whole file and write nothing. Otherwise each row gets an outcome: created, linked, already imported, skipped, unresolved (ambiguous with no choice), or failed (invalid). A link choice must be one of the row's candidates. Stores file name, size, headers, mapping, importer, import time, and per row the row number, raw values, fingerprint, source ID, candidates, errors, and who resolved it.
  - `resolveRow`: create / link / skip for a row left unresolved, recorded with resolver and time. Import counts and status refresh.
  - `listImports`, `getImport` (rows with raw values and outcomes), `equipmentLineage` (import rows and visit links for one record).
  - Legacy visit bridge: `listVisitEquipment` and `linkVisitEquipment`. A link is a separate record (`projectEquipmentVisitLinks`); the visit's equipment row, evidence, decisions and deliverable snapshots are not modified. Same link again is a no-op; linking a visit row that is already linked elsewhere fails with `VISIT_EQUIPMENT_ALREADY_LINKED`. Engineers can link only rows from visits they lead.
- Schema: new tables `projectImports`, `projectImportRows`, `projectEquipmentVisitLinks`; `projectEquipmentEvents.action` widened to `created | import_row_linked | visit_equipment_linked` with optional `importRowId` / `visitEquipmentId`. Additive only; existing rows remain valid.
- UI: `/projects/[projectId]/import` (linked from the register as "Import schedule"): choose CSV → map columns (guessed from headers, all editable) → row-by-row review with a decision menu for ambiguous rows (decide later / create new / same as candidate / skip) → import. A failed commit keeps the same idempotency key so "Try import again" cannot save twice. Import history with per-row raw values, outcomes and errors; unresolved rows can be resolved in place; failed rows explain how to retry. "Link site visit equipment" section. Opening a record on the register now shows its source rows (file, row, every original column) and visit links.
- Synthetic files for the human gate: `sample-data/inc003-synthetic-schedule.csv` and `sample-data/inc003-synthetic-schedule-corrected.csv` (intended for the DC-1 lookup seed project).

## Automated evidence (cloud working copy, Linux, Node 22)

- `npx vitest run --config vitest.config.mts`: 10 files, **66 tests pass** (56 existing + 10 new in `tests/convex/project-import.test.ts`): preview writes nothing; raw rows, importer and file metadata kept; same tag in two rooms stays separate; idempotent replay and re-import recognition; existing tag is ambiguous and stays unresolved until a human resolves it; commit-time create/link/skip and rejection of a link to another project's record; deterministic source-ID match without tag matching; malformed file rejected whole, bad rows reported while good rows import, corrected-file retry creates only the fixed row; access (non-creator engineer and other firm denied, owner allowed); other project's imports not counted; visit bridge leaves the visit row and deliverable package byte-for-byte unchanged.
- `tests/convex/preparation.test.ts` (existing visit import) passes unchanged.
- `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run audit:prod` (0 vulnerabilities): pass.
- `npm run build:web` with placeholder Clerk/Convex values: **succeeds**, route `/projects/[projectId]/import` built.
- Playwright: a signed-out protection test for `/import` was added to `tests/e2e/project-register.spec.ts`. The smoke suite **was not run successfully in the cloud copy**: with placeholder Clerk keys all three register tests fail, including the two pre-existing ones, so this is an environment limit, not a result. It must run on the developer machine.
- `convex/_generated/api.d.ts` was updated by hand for the two new modules; `npx convex dev --once` on the Mac regenerates it.

## Developer machine (Niko's Mac)

Run on 2026-10-28; results in [Developer machine run (2026-10-28)](#developer-machine-run-2026-10-28) below.

## Human gate (2026-10-30)

Product owner closed the review on 2026-10-30 ("no just proceed") and accepted the matching rules, without a recorded hands-on walkthrough of the sample files. The automated tests cover the same three items (repeated tags in different rooms, raw row and file lineage, corrected-file retry). The four rules below are accepted as product rules.

## Not verified by hand

- Signed-in browser walkthrough of preview → resolve → commit → retry.
- Human gate items in [INC-003](INC-003.md): repeated tags in different rooms not merged, raw headers/values and file name usable for audit, failed row retried without duplicating successful rows.

## Product rules (accepted 2026-10-30)

1. A shared tag alone never links rows; it only makes the row "needs a decision". Automatic linking happens only on a mapped Source ID seen in an earlier import, or an identical raw row.
2. A matched row does not change the existing record's fields; differences are visible in the preview and kept in the raw row. Changing a record from an import is left for INC-005 (human-reviewed change).
3. Failed rows are retried by re-importing the corrected file, not edited in the app.
4. CSV only; XLSX stays conditional on pilot files.

## Developer machine run (2026-10-28)

Run on Niko's Mac in `/Users/niko/Developer/Aetos`, branch `codex/inc-001-project-register`, HEAD `30de1ea` with the INC-003 changes uncommitted. No code changes were needed.

- `npx convex dev --once` against the development deployment (`admired-dachshund-55`): succeeded. Added indexes for `projectEquipmentVisitLinks` (by_equipment, by_project, by_visit_equipment), `projectImportRows` (by_equipment, by_import, by_project_and_fingerprint, by_project_and_source_key) and `projectImports` (by_project, by_project_and_idempotency). "Convex functions ready". `convex/_generated/api.d.ts` regenerated with no further diff.
- `npm run check` exited 0:
  - format:check: passed (all matched files use Prettier code style).
  - typecheck (web, convex, tests): passed.
  - lint (web, backend): passed.
  - audit:prod: passed, 0 vulnerabilities.
  - test:convex: passed, 10 files, 66/66 tests.
  - build:web (`next build`): passed; `/projects/[projectId]/import` route built.
  - test:e2e (Playwright, chromium): passed, 11/11 tests, including "schedule import requires sign-in".
- Signed-in browser import of `sample-data/inc003-synthetic-schedule.csv`: not run (no dev server on localhost:3000). Still listed under "Not yet verified".
