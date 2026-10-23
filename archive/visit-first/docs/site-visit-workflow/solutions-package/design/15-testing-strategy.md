# 15. Testing strategy

## 15.1 Test levels

| Level | Existing tool | Focus |
|---|---|---|
| Static/code checks | Existing `npm run check`: Prettier, TypeScript, ESLint, production dependency audit, production build | Project-wide baseline; run under Node 24 after feature changes. |
| Function/domain tests | No dedicated Convex test helper is selected | Authorization, validation, state transitions, idempotency, revision conflicts, firm isolation. Choose a compatible test harness before the backend increment; don't claim coverage from lint/typecheck alone. |
| Browser workflow tests | Playwright 1.63.0 | Authenticated role journeys, empty/loading/error states, preparation/import correction, evidence state, suggestion decisions, review/publication. |
| Manual/device tests | Browser matrix and later physical field devices TBD | Keyboard/accessibility target, upload interruption, offline persistence, low storage, permissions, app closure/reopen, sign-out, device loss. |

## 15.2 Test data and isolation

Use synthetic firms A and B, separate owner/admin and engineer identities, unrelated records, and seeded visits/evidence with fake images/notes. Never copy real customer evidence into CI or preview. Isolate Convex test deployments per environment/run where possible; clean up seeded data and files. Keep secret values out of test logs and screenshots.

## 15.3 Required acceptance coverage

- Signed-out, wrong-firm, firm-wide owner/administrator access, engineer lead, non-lead engineer denial, and revoked-membership cases for each protected operation.
- Equipment import with valid, invalid, duplicate, and partially rejected rows; no silent loss.
- Evidence save/queue/upload/finalize success, network loss, retry, duplicate request, storage success plus metadata failure, unsupported file, and access revoked before download.
- Unmatched/location-only evidence stays unresolved until a human acts; Not Observed never means Missing automatically.
- Suggestions remain provisional until explicit accept/change/reject; original source remains traceable.
- In Review is not Published; incomplete or stale revisions cannot publish; paired schedule/report publication is all-or-nothing; correction preserves the previous published revision.
- Empty/loading/error/success browser states and no data leakage in rendered errors or logs.
- Later mobile acceptance on supported real devices, including app termination/reopen and offline retry. Browser mocks do not prove device durability.

## 15.4 Release verification

For each meaningful code increment, run the existing `npm run check`, focused behavior tests, and a browser walkthrough of the changed workflow plus a relevant failure case, per repository guidance. No tests were run for this design document task.
