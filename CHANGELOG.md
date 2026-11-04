# Changelog

All notable changes to Aetos Flow are recorded here.

This project follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Added controlled issue packages and a manual transmittal log: a package snapshots the exact accepted revision of each deliverable, work that is not accepted, is blocked or has unanswered change impacts needs an authorised override with a reason, recipients, method, time and receipt are logged by hand, and a reissue creates a new package without altering the original. Aetos Flow does not send anything. Awaiting product owner review.

- Added site reconciliation: a visit can list the project equipment it plans to check, record what was seen (with uploaded evidence, a snapshot of the project value, and unknown locations left unresolved), and send a difference to change review as a proposal. The project record changes only when a named project reviewer approves. Not observed is kept as a note and never becomes confirmed missing. A visit equipment list that is already linked to project records can no longer be re-imported. Awaiting product owner review.

- Added output review and stage readiness: owners submit a specific revision of a deliverable, the assigned reviewer accepts or returns it with a comment, and accepted revisions stay on record when a new one is started. Dependencies (loops are refused) and blockers are recorded, and each stage shows readiness with the reasons it is not ready, including unanswered change impacts. A stage with no required deliverables is never shown as ready. Readiness is a summary, not a sign-off. Awaiting product owner review.

- Added design stages and assignments: editable mechanical and electrical starter templates (plus firm templates saved as versions) are copied into a project as stages and deliverables, each with an owner, reviewer, due date and room/system context. Reassignments are logged, an accepted output is closed to reassignment, and a person who loses project access is flagged for reassignment. A project stage view and a "My work" list group work by project and stage, not as a Kanban board. Awaiting product owner review.

- Added deliverable change impact: approved changes can be linked to the deliverables they may affect, from shared room, system or equipment or by a person's choice. Each link needs an owner's answer with a reason (updated, not affected, needs clarification or waived by an authority), unanswered links keep the project from showing all-clear, and a project change timeline filters by room, system, discipline, status, date and deliverable. Impact is a prompt to check, not a claim that every affected output was found. Awaiting product owner review.

- Added change review: engineers propose source-backed changes to spec values or register details (room, system, tag and so on), and a named project reviewer approves, edits and approves, returns or rejects each one. The current value stays in force until approval, approvals keep the previous value in history, and an approval against a value that changed in the meantime is refused until the proposer brings the proposal up to date. Differences on matched import rows can be sent to review, and approved values whose source has a newer revision are flagged for re-check. Owners and administrators name project reviewers; spec approvals now require one. Product owner review passed 2026-10-30.

- Added project equipment schedule import: choose a CSV, map columns, and review every row before saving. Rows that share a tag with an existing record are never merged without the engineer's choice; rows link automatically only by a mapped source ID or an identical earlier row. Imports are idempotent, keep the file name, importer, original headers and row values, report failed and unresolved rows, and can be retried with a corrected file without duplicating records. Visit equipment rows can be linked to project records without changing visit evidence or reports. Product owner review passed 2026-10-30.

- Added the room/system equipment lookup: search by tag, type, model, room, system or value; filter by discipline, area, room, system and status; group by room or system with unassigned records shown; up to four key values per equipment type with Current, Needs source check, Proposed, No value and No match kept distinct; duplicate-tag and gap indicators; a compact second-monitor view; and an internal synthetic demo seed. Product owner review passed 2026-10-28.

- Brought the refined Aetos dashboard to signed-in users: a shared workspace shell (sidebar, header, account controls, theme toggle) now frames Home, Projects, equipment registers and specifications, Team access, and site-visit screens. Home shows real project and visit counts from Convex; sample metrics and preview role controls are no longer shown to signed-in users, and unbuilt features are labelled Planned.

- Added source-linked typed equipment specifications, immutable revisions and source checks, owner/admin approvals, current/superseded history, review conflict protection, and visible inaccessible-source warnings. Synthetic signed-in workflow verified; Product owner review passed 2026-10-28.

- Added a project-owned draft equipment register with room/system context, firm/project authorization, and creation audit events, independent of site visits. Signed-in owner creation and persistence are verified in development; product-owner human review remains pending.

- Added Clerk sign-in and Convex token-provider scaffolding, including a protected-route proxy when a Clerk development instance is configured.
- Added a plain-language sign-in setup screen and documented the required local and Convex issuer settings without storing secret values.
- Added reachable Clerk sign-up, protected route redirects, and first-owner firm workspace setup backed by Convex.
- Added firm membership and server-side identity, membership, and role guards with synthetic authorization tests.
- Added synthetic Convex tests for workspace creation and browser checks for the protected home, sign-in, and sign-up routes.
- Added firm team administration: owner invitations, role assignment, member deactivation, and server-side membership management checks.
- Added pending invitation acceptance through Clerk and a protected Team Access screen for owners and administrators.
- Added Convex tests for invitation lifecycle, team permissions, role changes, last-owner protection, and deactivated membership; added a signed-out team-page browser check.
- Added engineer-owned project and visit preparation with a validated, mapped CSV equipment import that preserves original columns and rejects invalid lists without replacing saved equipment.
- Added project and visit preparation screens, firm/lead access checks, 21 synthetic backend checks, and browser checks for sign-in protection.
- Allowed firm owners and administrators to perform engineering workflow actions across their firm; engineers remain limited to visits they lead.
- Added evidence upload and review with authenticated private previews, source association history, and scheduled cleanup for old unregistered uploads that uniquely match abandoned upload intents.
- Added source-linked unconfirmed equipment suggestions, append-only lead-engineer decisions, revision and retry protection, and explicit Not Observed versus Confirmed Missing states. Suggestion creation remains internal-only; no AI processor is connected.

### Changed

- Light/dark preference now applies before first paint on every screen and persists across reloads and tabs, without hydration errors.

- Restored full lint checks by typing the existing deliverable helper and selecting schedule fields explicitly; retained visit publication validation and regression coverage.

- Updated the architecture and build guidance to record Clerk as the selected identity provider.

### Security

- Kept project, visit, and equipment data behind active firm membership and lead-engineer checks; evidence files and production customer-data access remain disabled.
- Kept membership and role checks in Convex. Development is connected; production identity and customer-data use remain gated.
- Restricted suggestion decisions and observation-state changes to the assigned lead engineer; firm administrators can inspect but cannot record engineering conclusions.
