# INC-001 verification — 2026-10-20

**Branch:** `codex/inc-001-project-register`. Existing modified/untracked work preserved. No commits, resets, or production-data operations performed.

## Verified implementation

- `convex/projectRegister.ts`: authenticated, firm/project-scoped create/list; stable equipment IDs; field validation; missing-field indicators; actor/time creation events.
- `convex/access.ts`: owner/admin firm-wide project access; engineers restricted to projects they created or visits they lead; unsupported permissions denied. Review/approval rights are not introduced by this increment.
- `apps/web/src/app/projects/`: visit-independent project creation, register entry, equipment form and list, loading/empty/error/success UI. Presence in source does not establish connected browser behavior.
- Existing visit tables/snapshots preserved. Existing synthetic visit, evidence, suggestion, and deliverable tests pass.

## Fresh checks

| Check | Result |
|---|---|
| `npm run check` | PASS, exit 0 |
| Formatting, types, full lint | PASS |
| Production dependency audit | PASS, 0 vulnerabilities |
| Convex suite | PASS, 42 tests across 7 files |
| Production build | PASS |
| Chromium browser suite | PASS, 9 tests; signed-out smoke/protection coverage |
| Focused project register Convex suite | PASS, 6 tests |

The first sandboxed check stopped at the audit because registry DNS was unavailable. The network-enabled rerun passed the full command. The register browser smoke test now lives at the path specified by INC-001. It does not test signed-in create/open or empty/error/success states.

## Preview and remaining gates

The existing port-3000 process was preserved. Chrome observed an internal server error after its sign-in redirect; a direct request subsequently timed out. A fresh production preview on `http://localhost:3001/projects` successfully redirected to Clerk and visibly rendered the development sign-in form. The initial pass had no authenticated Aetos session. The user subsequently signed in and authorized continuation.

### Signed-in follow-up

- Found the deployed development backend was missing `projectRegister:list`; the project page correctly displayed its retry/error boundary. Generated types alone had not deployed the implementation.
- Confirmed the configured deployment class was `dev`, then ran `npx convex dev --once` successfully. This deployed the current schema/functions and regenerated bindings against the existing development deployment. No production deployment used.
- Created “Synthetic MEP verification 2026-10-20” at synthetic site “Synthetic office” without creating a visit.
- Opened its empty equipment register; observed “No equipment has been added to this project yet.”
- Submitted a blank record; observed “Add an equipment type or description before saving.” No record was created.
- Saved `SYN-CRAC-01`, a synthetic CRAC unit in Building A / Data Hall 1 / Cooling / North wall; observed success and the draft record.
- Saved “Synthetic pump” with only a type; observed Incomplete and missing Discipline, Room or location, System.
- Reloaded the page; observed account loading and both persisted equipment records with the same field values.
- Returned to Projects; the new project has no visits and existing visit links remain available.
- Re-ran `npm run check` after development sync: exit 0; formatting, types, lint, audit (0 vulnerabilities), 42 backend tests, production build, and 9 Chromium smoke tests pass.

Connected browser verification used the existing owner's development session. A second engineer/foreign-firm browser session was not available; those denial paths are verified by the synthetic backend suite. Signed-in creation is manually browser-verified, not yet part of the repeatable Playwright smoke suite. No engineering approval capability is claimed in INC-001.

Screenshot: `/tmp/aetos-inc001-register.png`.

Human gate, confirmed by user “proceed.” on 2026-10-20:

1. Confirm project, equipment, room/system relationships support the first representative MEP project without requiring a site visit.
2. Review role behavior: an engineer can see only intended project scope and only an authorized reviewer can later approve changes.
3. Confirm the project entry point no longer describes a new project as necessarily beginning with a visit.

INC-001 is completed following explicit sign-off. INC-002 may now start. Source-linked specifications/history belong to INC-002; assignment and transmittal increments retain their planned order.

## Framework boundaries

Active feature `site-visit-workflow` resolves in features.toml. Execution is legacy single-repo mode with no configured write-role restriction. Hook checks at entry and exit found no active hook or preset declarations in the available project/framework layers; example config files are not enabled configuration. No quality package is present, so increment acceptance criteria and the repository check are the verification anchors. KB closure update uses the verified working-tree reference; no merged commit is claimed.
