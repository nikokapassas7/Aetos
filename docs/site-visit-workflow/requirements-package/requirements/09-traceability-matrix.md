# Functional requirement traceability matrix

These IDs are the stable requirement keys for the implementation plan. Each maps to the detailed user outcome and acceptance criteria in [04-user-stories.md](04-user-stories.md).

| Requirement ID | Story | Priority | Requirement summary |
|---|---|---|---|
| FR-P0-001 | US-001 | P0 | Create project-owned equipment with location/system context and authorization |
| FR-P0-002 | US-002 | P0 | Preview, map, import, preserve raw rows, resolve ambiguous matches, recover failures |
| FR-P0-003 | US-003 | P0 | Store source-linked typed specification values with revision/location and verification state |
| FR-P0-004 | US-004 | P0 | Search current equipment/spec values by project, room/system, tag/type; show status/source |
| FR-P0-005 | US-005 | P0 | Browse project equipment grouped by location/system with gap indicators |
| FR-P0-006 | US-006 | P0 | Preserve and display immutable value/change history and reviewer decisions |
| FR-P0-007 | US-007 | P0 | Enforce firm/project authorization and audit material record/file operations |
| FR-P1-001 | US-008 | P1 | Propose source-backed selection/value changes without replacing current value |
| FR-P1-002 | US-009 | P1 | Permit authorized reviewers to approve/edit/reject/return and promote approved revisions |
| FR-P1-003 | US-010 | P1 | Show potential deliverable impacts and require human owner disposition |
| FR-P1-004 | US-011 | P1 | Provide project change timeline with contextual filtering and authorized links |
| FR-P1-005 | US-012 | P1 | Show source freshness and flag newer sources without silent replacement |
| FR-P2-001 | US-013 | P2 | Configure/instantiate editable stage and deliverable templates |
| FR-P2-002 | US-014 | P2 | Assign deliverable owner, reviewer, due date, and engineering context |
| FR-P2-003 | US-015 | P2 | Show assigned work grouped by project/stage/context, not Kanban-first |
| FR-P2-004 | US-016 | P2 | Submit a versioned output for reviewer acceptance/return |
| FR-P2-005 | US-017 | P2 | Summarize stage readiness, blockers, owners, dates, and review state |
| FR-P2-006 | US-018 | P2 | Record explicit dependencies/blockers and prevent false readiness |
| FR-P3-001 | US-019 | P3 | Prepare a visit linked to project equipment/locations |
| FR-P3-002 | US-020 | P3 | Capture/associate evidence with accurate upload/review states and history |
| FR-P3-003 | US-021 | P3 | Reconcile field discrepancy through human-reviewed project update |
| FR-P4-001 | US-022 | P4 | Assemble approved deliverables at locked revisions into an issue package |
| FR-P4-002 | US-023 | P4 | Record external recipients, send event, delivery evidence, and immutable reissue history |

## Cross-cutting constraints

All FRs that expose project data inherit the firm/project access requirement in FR-P0-007. All changes to an approved engineering value inherit the source/decision/history rules in FR-P0-003 and FR-P0-006. P0 acceptance criteria are listed in [07-acceptance-and-validation.md](07-acceptance-and-validation.md).
