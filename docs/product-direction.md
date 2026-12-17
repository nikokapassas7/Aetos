# Aetos Flow — current product direction

**Status:** Current source of truth as of 2026-10-23. Read this before any other product document.

## Value proposition

Aetos Flow gives each MEP project a live, source-linked equipment and specification record, organised by room and system. An engineer can see the current approved selection, its key values, and the document and revision each value came from. Changes to that record are reviewed by a person and linked to the deliverables they may affect. Site visits feed observed conditions and evidence into the same record. Coordination is organised by design stage and deliverable, not by a Kanban board.

## Where the detail lives

| Need                                 | Document                                                                                                                                                                                                                                      |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Requirements (FR-P0-001 … FR-P4-002) | [Requirements index](site-visit-workflow/requirements-package/requirements/00-index.md)                                                                                                                                                       |
| Prioritised capabilities             | [Prioritized feature list](site-visit-workflow/requirements-package/requirements/03-prioritized-feature-list.md)                                                                                                                              |
| Design                               | [Rebaseline design index](site-visit-workflow/solutions-package/design/rebaseline/00-index.md)                                                                                                                                                |
| Build order and status               | [Rebaseline implementation package](../.framework-output/implementation/site-visit-workflow/rebaseline/implementation-package.md), [increment status](../.framework-output/implementation/site-visit-workflow/rebaseline/increment-status.md) |
| Discussion concept                   | [MEP project delivery concept](mep-project-delivery-concept.md)                                                                                                                                                                               |

## Capability areas

| Code | Area                                              | Priority   |
| ---- | ------------------------------------------------- | ---------- |
| A    | Live equipment and specification record           | P0         |
| B    | Find and use the record (room/system lookup)      | P0         |
| C    | Bring data in (schedule import, visit bridge)     | P0         |
| D    | Changes and deliverable impact                    | P1         |
| F    | Engineering coordination by stage and deliverable | P2         |
| E    | Site visits as supporting evidence intake         | P3         |
| G    | Issue packages and transmittals                   | P4         |
| H    | Firm workspace, access and trust                  | Foundation |

## Archived documents

The earlier visit-first product ("Site Visit Software") documents were moved to [`archive/visit-first/`](../archive/visit-first/) on 2026-10-23: the MVP PRD, product overview, rollout plan, baseline site-visit workflow, build guide, post-MVP backlog, the visit-first requirement and design files, the visit-first implementation package (old INC-001…INC-007), and the early-scaffold technical snapshot (`docs/web-app-internal/`). The knowledge base's visit-first solution context is archived the same way in its own repo. They are not the current plan. INC-009 may reuse their site-visit detail.

## Identifier note

Three requirement ID schemes exist. Use the rebaseline IDs (`FR-P0-001` style) for new work. `FR-1`…`FR-11` belong to the MVP PRD and `FR1.1.1` style IDs to the old visit-first package. Increment IDs INC-001…INC-010 mean the rebaseline increments; the old INC-001…INC-007 are historical.

## Decisions made

1. **Lookup before import (2026-10-24).** INC-004 room/system lookup was built before INC-003 import, on seeded synthetic data, so the core hypothesis can be tested first. Its key values per equipment type, room-first grouping and 30-second target were confirmed by the product owner on 2026-10-28 (see the INC-004 refinement).
2. **Technical approval authority (2026-10-28).** A named project reviewer approves engineering values. Since INC-005 (2026-10-30) the code enforces this for spec approvals, change decisions and source checks; owners and administrators name reviewers per project. Visit suggestions still use the lead engineer.
3. **Import matching rules (2026-10-28, accepted 2026-10-30).** INC-003 never links an imported row to an existing record on a shared tag alone; the engineer decides. Rows link automatically only by a mapped source ID seen in an earlier import, or when the identical raw row was imported before. A matched row does not change the record's fields by itself; since INC-005 its differences can be sent to change review and apply only after a named reviewer approves.
4. **Change review (accepted 2026-10-30).** Every change to a spec value or register field (room, system, tag, etc.) is a proposal citing a source or import row, decided by a named project reviewer (approve, edit and approve, return, reject). An approval made against a value that has since changed is refused until the proposer brings it up to date. A newer revision of a cited source flags the value for re-check and never replaces it. Who may approve is set by decision 17.

5. **Deliverable impact (built 2026-11-04, awaiting review).** Impact is a prompt, not an assertion. Only approved changes carry required answers. The assigned owner answers; a waiver needs a named reviewer or firm owner/administrator; every answer needs a reason. "All clear" means every linked impact has an answer.
6. **Stages and review (built 2026-11-04, awaiting review).** Templates are editable starting points copied into each project. A deliverable's reviewer is separate from the named project reviewer, and cannot review their own submission. Readiness is never green for a stage with no required deliverables.
7. **Site reconciliation (built 2026-11-04, awaiting review).** Observations reach the record only as change proposals. Not observed never becomes confirmed missing there. A visit list already linked to project records cannot be re-imported (BUG-002).
8. **Manual issue logging (built 2026-11-04, awaiting review).** Issue packages snapshot accepted revisions; unready work needs an authorised override with a reason; the transmittal log is manual and nothing is sent by the system.

9. **Simpler navigation (2026-11-11, default while the product owner reviews).** The sidebar is Home, Projects and Team. Home shows what needs the signed-in person across projects (reviews, returned proposals, their deliverables); the separate My work page folds into it. A project has five tabs: Overview, Equipment (register, lookup and import in one list with a side drawer), Changes (review queue and deliverable impact), Deliverables (stages, deliverables and issue packages) and Site visits. Old addresses redirect.
10. **AI suggestion screens hidden (2026-11-11, default).** The visit suggestion review is unreachable until AI processing exists; the code is kept.
11. **Brand descriptor (2026-11-11, default).** "MEP project record" with the line "The current answer, with its source." The survey-led lines are retired.
12. **Value types (2026-11-11, accepted by the product owner).** Specification values can be text, number (with units), yes/no or date (YYYY-MM-DD). Instead of a fixed pick-list, forms suggest field names and text values already used in the project, and a known field name fills in its usual type and units.
13. **Direct edits to draft items (2026-11-11, accepted by the product owner).** An equipment item with no approved value and no proposal in review is a draft: anyone who can edit the project can change its details (tag, type, room, system and so on) directly, logged as a `draft_edited` event with before and after. Once a proposal is waiting or anything is approved, details change only through change review. Specification values always go through review.
14. **Hardening (2026-11-11).** Security headers on every response; a production build without sign-in keys serves only the home and sign-in pages and refuses API routes; member display names come from sign-in, not email.
15. **Simpler deliverables (2026-11-11, asked for by the product owner).** The Deliverables tab is one list with stage tags (filter chips per stage, a search box and an Add button), like issues tagged to an epic. Each deliverable opens its own page with details, files and revisions (upload a file up to 100 MB or give a document number or link; the named reviewer accepts or sends it back), comments and a change log. Stage readiness no longer has its own card on the Overview. Blockers and dependencies stay in the backend but have no screen for now. File download links come from Convex storage and are hard to guess but not signed per user; acceptable for synthetic pilot data, to revisit before real customer files (H7).

16. **Segments and four roles (2026-11-11, from the product owner's RBAC sheet; defaults shown to him while he reviews).** Company > segments > projects. Roles: Enterprise (the owner and administrators; reads every project, manages the team and segments, edits only projects they are on), Segment Lead (edits every project in their segments, reads the rest of the firm, puts people on projects and names reviewers there), Lead Engineer (edits every project in their segments, as in the sheet; chosen by the product owner 2026-11-11 over the recommended "only projects they are on"; one switch in `convex/access.ts`), Engineer / Designer (edits projects they are on, reads the rest of their segments). A person can be in several segments; a project is in at most one. Projects with no segment are seen by Enterprise, Segment Leads and the people on them. Read-only members can run no project change at all. Named project reviewers stay separate from role; who may approve is set by decision 17. Engineers / Designers do not start projects. Existing owners and administrators became Enterprise, engineers became Engineer / Designer. Screens that offer edit buttons still show them to read-only members; the server refuses the change and says why.

17. **Who approves a change (2026-11-13, product owner).** Approval still needs a named project reviewer. A Lead Engineer, Segment Lead or Enterprise reviewer may approve any change, their own included. An Engineer / Designer's change needs approval from one of those; an Engineer / Designer reviewer cannot approve their own change or another Engineer / Designer's, but can return or reject it. Enforced in `canApproveChange` in `convex/access.ts`; Home lists only changes the reviewer may approve.

18. **UX audit fixes (2026-12-16, asked for by the product owner).** From the UX audit against `.agents/skills/charles-ux-animation`: approving a change no longer needs a comment (an empty comment is recorded as "Approved as proposed." or "Corrected and approved by the reviewer."); returning or rejecting still needs one, checked beside the field. Reject sits apart from the other review actions. Proposals are compact, with one review form open at a time, and a finished decision is confirmed above the list. Team role and segment changes save at once and offer Undo for 6 seconds beside the row. Dates use one style across the app. Dialogs and the equipment drawer animate in and out and respect reduced motion.

19. **Design-principles fixes (2026-12-16, asked for by the product owner).** From the second UI review (Claude Doc "Aetos Flow UI review: design principles"): a decided change confirms in its own card, holds, then folds out of the list, replacing the banner above the list from decision 18. The review form shows one Approve button, an "Edit value first" link and a "Send back…" choice that opens the comment with Return and Reject. The "I reviewed the value…" checkbox is removed; the note under Approve says approving confirms the value, units, cited source and replaced value were checked. Equipment search keeps the last results on screen, dimmed, while new ones load. Deliverable comments show at once while sending. The header photo is full strength on Home only.
20. **Expandable sidebar and one button language (2026-12-17, asked for by the product owner).** The sidebar Projects item has a chevron that shows the five most recent projects: the ones this person opened last on this device, topped up with the newest. Open or closed is remembered per device and starts open. Text actions never underline on hover; they get a soft tinted pill (`text-action` on its own line, `text-inline` inside a sentence). Links that act as buttons use the shared button styles (`buttonVariants`, sizes `md` h-9 for toolbar actions and `lg` h-10 for primary actions). Opening after a click wipes the list in with the existing 180ms reveal; the chevron flips without spinning and closing is instant (product owner chose this Dec 17). No pill shapes: badges, tags and filter chips are rounded rectangles (rounded-sm for small badges, rounded-md for chips); only dots, avatars and thin progress bars stay fully round (Dec 17).

## Open decisions

1. **Visit-first leftovers.** Deliverable package UI, CSV/DOCX export, AI extraction, coverage check, voice notes and the mobile field app are on hold until INC-009 unless re-prioritised.
