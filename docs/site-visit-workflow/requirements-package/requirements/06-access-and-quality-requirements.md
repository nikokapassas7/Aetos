# Access, security, and quality requirements

## Access and security

- Authenticated identity is required for project data. Every Convex query, mutation, action, and protected file access must enforce firm and project membership server-side.
- Roles must distinguish at least view, edit/propose, review/approve, project administration, and firm administration. The exact mapping to current owner/admin/engineer roles is a design decision; avoid overcomplicated ACLs until validated.
- A user cannot gain access by guessing IDs or supplying another firm's project/evidence/document IDs.
- Authorization applies consistently to project equipment, specification values, source files, evidence, change history, tasks, and deliverables.
- Record actor and timestamp for material changes, approvals, access-sensitive package events, and membership changes.
- Do not enable real customer drawings/equipment data until production identity, account recovery, permissions, storage access, and operating policy are reviewed.
- Retention, deletion, data residency, applicable privacy laws, contract terms, backup/recovery, and support commitments remain unresolved; do not promise them yet.

## Engineering integrity

- No AI or automation may silently approve/change a design value or declare a deliverable unaffected.
- Source and revision state must be visible beside values and change decisions.
- Preserve the raw imported row/file and evidence even when normalized fields are edited.
- Distinguish not observed, missing, unverified, stale, proposed, approved/current, superseded, rejected, and inaccessible states where relevant.

## Usability and quality

- Primary lookup surfaces support clear loading, empty, success, error, and permission-denied states.
- Engineer can locate project data using room/system/equipment terms and see the source without needing to understand internal identifiers.
- Search and listing must paginate or otherwise bound results; large project scale is unknown and must be tested with representative seeded data.
- The app must clearly communicate when its project record was last verified and whether external sources are synchronized or merely linked/imported.
- All interactions for creating, approving, superseding, and associating records should be usable from the web workspace; mobile capture is a later choice.
- Accessibility conformance level, supported browsers, and quantitative performance/availability targets are open decisions. Choose and document them during design before a pilot.
- Import and storage failures must be recoverable and must never present a local save as a successful server save.

## Technical constraints

- Keep data/business rules and access checks in Convex and use generated typed API.
- Use current stack and smallest complete vertical slice. Avoid separate services, mobile client, background extraction pipeline, or broad integrations until first-value proof requires them.
- Add focused tests for meaningful rules and access boundaries; project repository guidance requires `npm run check` and browser workflow verification for code changes.
