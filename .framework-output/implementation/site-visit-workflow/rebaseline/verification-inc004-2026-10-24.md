# INC-004 verification — 2026-10-24

**State:** implemented; automated checks pass (full `npm run check` on the developer machine, 2026-10-24); human gate passed 2026-10-28.
**Source:** working tree on `codex/inc-001-project-register` (local checkpoint commit only; nothing pushed, merged or deployed to production).

## What was built

- `convex/projectLookup.ts` — `search` query. Permission check through `requireProjectAccess(…, "view")`. Reads at most 500 equipment records and 4,000 revisions, approvals, source checks and sources per project through new `by_project` indexes; above that it fails with `LOOKUP_LIMIT_REACHED` rather than returning partial values. Returns at most 200 rows per call (default 50, "Show more" adds 50).
- Search: one text box, all words must match, over tag, type, description, discipline, building/area, room, system, location notes, and the text of current approved values (any field, including model).
- Filters: discipline, building/area, room, system (each with an "unassigned" option), and status: needs attention, waiting for review, needs source check, missing values or location, fully current.
- Grouping: Building/area › Room (default) or System. Records with no room or system appear under "Unassigned location" / "Unassigned system", last, never hidden. Group headers show record and needs-attention counts.
- Value states, kept distinct: **Current** (approved, source's latest human check is available), **Needs source check** (approved, source latest check is missing, inaccessible, unverified or superseded), **Proposed only** (draft, no approved value), **No value**, and the separate **No matching equipment** result. A newer draft beside an approved value shows as "Proposed: … · not approved" under the current value, never in its place. Unsourced drafts say so.
- Key values per type come from `convex/lookupKeyValues.ts` (CRAC/CRAH, AHU/RTU, Chiller, Pump, Fan; Other = first four approved fields alphabetically). Field names are matched against common schedule aliases.
- Duplicate tags are flagged on each affected row. Missing register fields are listed per row.
- UI: `/projects/[projectId]/equipment`, linked from the register as "Find equipment by room or system". Filters live in the URL, so a view survives reload and can be shared within the firm. "Open compact view" opens a ~460 px window (`?view=compact`) with project and room/system context pinned at the top. "Details & history" opens the existing INC-002 specification panel (sources, checks, history, approval) inline.
- The page states that values are entered and approved by people in the workspace, that nothing is synced from another system, and that source checks are manual.
- The sidebar "Room & system lookup · Planned" placeholder was removed because the lookup now exists inside each project.
- `convex/lookupSeed.ts` — internal `seedSyntheticProject` mutation (not callable from the browser). Creates "DC-1 Synthetic Data Centre (lookup demo)": 36 records across Data Hall A, Data Hall B and the Mechanical Plant Room, systems CRAH cooling, Chilled water, Condenser water and Ventilation, plus one unassigned record. Includes a duplicate tag (CRAH-B-04), a superseded value (CRAH-A-01 100 → 110 kW), a source later marked missing (chiller submittal), a pending Rev D proposal (CRAH-B-02), an unsourced draft (EF-3 airflow), and gaps (EF-4 no values, CWP electrical, AHU-2 discipline). Idempotent by project name.

## Automated evidence (cloud working copy, Linux, Node 22)

- `npx vitest run --config vitest.config.mts`: 9 files, **56 tests pass**, including 9 new tests in `tests/convex/project-lookup.test.ts` (grouping, unassigned last, system grouping, current vs superseded, proposal beside current, missing source, no value vs unsourced draft vs duplicate tags, search fields, filters and pagination bounds, and access: admin allowed; non-creator engineer, other firm, mismatched firm/project and signed-out denied).
- `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run audit:prod` (0 vulnerabilities): pass.
- `npm run build:web` and the Playwright smoke suite were **not** run in the cloud copy: the build needs the developer machine's Clerk/Convex environment (pre-existing; `/projects` fails to prerender without it). A signed-out protection test for the lookup route was added to `tests/e2e/project-register.spec.ts`.

## Developer machine (Niko's Mac)

See the section appended below by the Mac run for deployment to the development backend, seeding, and the full `npm run check` result.

## Not yet verified

- Signed-in browser walkthrough of the lookup and compact view is not covered by an automated test; it was done by the product owner in the running demo (see Human gate below).
- The 30-second lookup target was not stopwatch-timed against the file-search path.

## Product assumptions (from the refinement; confirmed 2026-10-28)

1. Key values per equipment type (table in [INC-004-refinement](INC-004-refinement.md)).
2. Room-first default grouping, with a System toggle.
3. 30-second lookup target for the human gate.
4. INC-004 before INC-003 on seeded data.

## Developer machine run (2026-10-24)

- `npx convex dev --once` against the development deployment: succeeded. Functions ready; added indexes `projectSourceChecks.by_project`, `projectSpecApprovals.by_project`, `projectSpecRevisions.by_project`. `convex/_generated` regenerated.
- `npx convex run lookupSeed:seedSyntheticProject`: succeeded with a single firm — `created: true`, projectId `jn782wt4yt8z4s07g62ytrmmjx8gxqqc`, 36 records (synthetic data only).
- `npm run check`: passed (exit 0). Prettier clean, typecheck clean, lint clean, `npm audit` 0 production vulnerabilities, Convex tests 56/56 passed (9 files), production build succeeded (includes `/projects/[projectId]/equipment`), Playwright smoke tests 10/10 passed.
- No local dev server was running on port 3000, so the `/projects` request was skipped.
- No code fixes were needed.

## Human gate (2026-10-28)

The product owner (Niko) reviewed the running demo against the synthetic seed and said all three review questions are good:

1. Lookup is fast enough: under 30 seconds.
2. The four key values per equipment type are right.
3. Room-first grouping is the right default.

Caveat: the 30-second target was judged by the product owner, not stopwatch-timed against a file-search baseline.
