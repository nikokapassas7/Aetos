# Aetos Flow — current product direction

**Status:** Current source of truth as of 2026-10-23. Read this before any other product document.

## Value proposition

Aetos Flow gives each MEP project a live, source-linked equipment and specification record, organised by room and system. An engineer can see the current approved selection, its key values, and the document and revision each value came from. Changes to that record are reviewed by a person and linked to the deliverables they may affect. Site visits feed observed conditions and evidence into the same record. Coordination is organised by design stage and deliverable, not by a Kanban board.

## Where the detail lives

| Need | Document |
|---|---|
| Requirements (FR-P0-001 … FR-P4-002) | [Requirements index](site-visit-workflow/requirements-package/requirements/00-index.md) |
| Prioritised capabilities | [Prioritized feature list](site-visit-workflow/requirements-package/requirements/03-prioritized-feature-list.md) |
| Design | [Rebaseline design index](site-visit-workflow/solutions-package/design/rebaseline/00-index.md) |
| Build order and status | [Rebaseline implementation package](../.framework-output/implementation/site-visit-workflow/rebaseline/implementation-package.md), [increment status](../.framework-output/implementation/site-visit-workflow/rebaseline/increment-status.md) |
| Discussion concept | [MEP project delivery concept](mep-project-delivery-concept.md) |

## Capability areas

| Code | Area | Priority |
|---|---|---|
| A | Live equipment and specification record | P0 |
| B | Find and use the record (room/system lookup) | P0 |
| C | Bring data in (schedule import, visit bridge) | P0 |
| D | Changes and deliverable impact | P1 |
| F | Engineering coordination by stage and deliverable | P2 |
| E | Site visits as supporting evidence intake | P3 |
| G | Issue packages and transmittals | P4 |
| H | Firm workspace, access and trust | Foundation |

## Archived documents

The earlier visit-first product ("Site Visit Software") documents were moved to [`archive/visit-first/`](../archive/visit-first/) on 2026-10-23: the MVP PRD, product overview, rollout plan, baseline site-visit workflow, build guide, post-MVP backlog, the visit-first requirement and design files, the visit-first implementation package (old INC-001…INC-007), and the early-scaffold technical snapshot (`docs/web-app-internal/`). The knowledge base's visit-first solution context is archived the same way in its own repo. They are not the current plan. INC-009 may reuse their site-visit detail.

## Identifier note

Three requirement ID schemes exist. Use the rebaseline IDs (`FR-P0-001` style) for new work. `FR-1`…`FR-11` belong to the MVP PRD and `FR1.1.1` style IDs to the old visit-first package. Increment IDs INC-001…INC-010 mean the rebaseline increments; the old INC-001…INC-007 are historical.

## Decisions made

1. **Lookup before import (2026-10-24).** INC-004 room/system lookup was built before INC-003 import, on seeded synthetic data, so the core hypothesis can be tested first. Its key values per equipment type, room-first grouping and 30-second target are provisional until the product owner confirms them (see the INC-004 refinement).

## Open decisions

1. **Technical approval authority.** Who may approve an engineering value: owners/admins (current spec-value code), the lead engineer only (current visit-suggestion code), or a named project reviewer. Pending product-owner decision.
2. **Value types.** Requirements ask for text, number, date and selection/reference values; code supports text, number and boolean.
3. **Visit-first leftovers.** Deliverable package UI, CSV/DOCX export, AI extraction, coverage check, voice notes and the mobile field app are on hold until INC-009 unless re-prioritised.
