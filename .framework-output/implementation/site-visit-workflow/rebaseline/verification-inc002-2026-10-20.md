# INC-002 verification — 2026-10-20

**State:** implemented, development-synced, automated and signed-in owner workflow verified; human gate passed 2026-10-28.
**Source:** preserved working tree on `codex/inc-001-project-register`; no commit/merge or production deployment claimed.

## Implementation and decisions

- Additive tables: `projectSources`, `projectSourceChecks`, `projectSpecRevisions`, `projectSpecApprovals`. No visit rows or published snapshots changed.
- Sources retain immutable title/revision/date/citation/link metadata. Corrected source revisions are new references. Source availability checks append actor/time/reason events rather than overwriting history.
- Values are text, finite number, or boolean. Numeric values require units; quantities can use `count`. Field names are normalized to lowercase for consistent current-value keys.
- Revisions preserve typed values, units, source ID, reason, author and timestamp. Approval appends reviewer identity/time/reason, prior approval ID and the exact source-check ID used. New drafts never silently replace approved values.
- Existing firm/project rules apply to every new public function. Project engineers may propose. Owners/admins may approve and mark sources available. Editors can flag unavailable, missing, superseded or unverified sources. Unsupported permissions deny.
- Approval requires source revision, date, citation, available status from an explicit reviewer check, and expected current approval ID. A stale approval fails with CONFLICT. A revision cannot be approved again.
- UI provides current approved values, source/citation/status/check dates, proposal entry, immutable history and explicit review reason/checkbox. Audit attribution retains stable account/revision identifiers behind an expandable detail; new audit events also snapshot readable display names.
- API validators cover arguments and responses. Project source and per-equipment revision/approval reads are bounded at 200; the UI reports pilot limits rather than silently truncating history.

## Fresh automated evidence

- Initial test-first run: 5 failures because projectSpecifications did not exist.
- Focused tests after implementation: 5 passed. Display-name regression assertion was added, observed failing, and passed after audit labels were implemented.
- Full repository `npm run check`: format, types, lint, production dependency audit (0 vulnerabilities), 47 Convex tests across 8 files, production build, and 9 Chromium smoke tests pass.
- The browser smoke suite protects signed-out routes. Connected specification behavior below is manually verified in Chrome, not repeatable signed-in Playwright automation.
- Duplicate generated `.next/types/* 2.ts` files caused one typecheck failure. Only these generated duplicates were removed; typecheck and build then passed.

## Connected Chrome workflow

Used the existing owner's development sign-in and the existing synthetic project/equipment from INC-001.

1. Opened equipment details; verified no current values and no history initially.
2. Added Synthetic CRA selection A, dated 2026-10-20, page 2 / row SYN-CRAC-01. Source began unverified. Recorded an explicit available-source check.
3. Proposed cooling capacity 20 ton against source A; no current approved value appeared until explicit approval with review reason and acknowledgment.
4. Added separate source B with page 3 citation and explicit source check. Proposed 22 ton. The 20-ton approved value remained current while 22 ton was proposed.
5. Approved revision B. Current became 22 ton; 20 ton remained in history as superseded with its original source A, reason, actor/time and approval.
6. Marked source B inaccessible. Current retained the historical approval but visibly showed inaccessible / needs review / availability not verified. No new verified/fresh status was inferred.
7. Created uncited model CRA-SYN-20. It displayed unverified; attempted approval was rejected with an explanatory message, and it did not enter current values.
8. Reloaded and reopened equipment details. Current 22 ton, superseded 20 ton, unverified model and source warning persisted.

No customer evidence, files, real engineering conclusions, production records, external messages, or permissions changes used. Only synthetic records were added.

Final review screenshot: `/tmp/aetos-inc002-specifications.png`. Final full check exited 0 after the audit-attribution UI change; final preview was restarted and persisted current/history/warning states rechecked.

## Human gate (2026-10-28)

The product owner approved and closed the review on 2026-10-28 ("approve it close it move on"). INC-002 is completed. No separate stopwatch or checklist results were recorded for the items below.

## Human gate checklist

1. Review a CRA-like example with multiple selection revisions and verify the latest approved values are obvious.
2. Confirm units, source revision, page/row citation, and last-verified state are comprehensible to an engineer.
3. Confirm inaccessible or missing sources do not make an approved value appear freshly verified.

## Limits and deferred work

Source links are validated http(s) references, opened in their own system; Aetos does not fetch or validate their external authorization. Manual citations are supported without uploading a file. Source access checks protect metadata through project permissions. Automated source monitoring, document ingestion, unit conversion, detailed proposal rejection/return, and deliverable-impact review are outside this increment. Numeric units are recorded, not converted or engineering-validated.

Second-role browser verification was unavailable; engineer/foreign-firm/project and review-role denial are covered by isolated Convex tests. No production authorization certification is claimed. INC-003 remains unstarted pending human acceptance. INC-002 KB closure is deferred until that acceptance; INC-001 KB closure is recorded separately.

Hook boundary checks: no configured hooks/presets in available project/framework configuration. No new external dependency, data store, authentication provider, or breaking existing interface introduced.
