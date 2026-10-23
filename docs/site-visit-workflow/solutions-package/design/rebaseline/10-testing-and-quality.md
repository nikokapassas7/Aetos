# Testing and quality strategy

## Per-increment minimum

- Focused Convex tests for access rules, state transitions, provenance, concurrency/revision checks, import matching/idempotency, and migration behavior.
- UI tests for search/filter, current-vs-pending-vs-superseded state, source access/failure, import preview and retry, reviewer decisions, and role-specific views.
- Browser workflow against real Convex development deployment, not disconnected mock screens, including relevant error/empty/access-denied cases.
- Preserve regression coverage for current visit upload/review and published snapshots while moving the equipment model.

## Essential security cases

- Unauthenticated request; wrong firm; unauthorized project; member removed after accessing project; engineer attempts approval without reviewer right; file ID from another project; stale signed/download reference.
- Assert no protected document/record existence leaks through error behavior.

## Data-integrity cases

- duplicate tags in different rooms/buildings; ambiguous imported rows; repeated import; partial parse failure; incompatible units; simultaneous proposals; stale revision approval; new source conflict; proposal withdrawal; source link no longer available; historical visit snapshot after project equipment migration.

## Human verification

- Engineer can answer fixed lookup questions from project companion while using their existing authoring process.
- An engineer can verify each value against source, identify stale/unverified state, and explain the decision history.
- PM/reviewer can handle a selection proposal and explicit impact disposition.
- Visit discrepancy does not overwrite approved data.

## Repository verification

For code changes, repository guidance requires `npm run check`, focused feature tests, and browser exercise of changed workflow including failure states. If environment/config prevents a check, mark it blocked/unverified in the increment; never claim success without result.
