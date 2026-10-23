# Frontend design

## Project workspace navigation

Project home is the main container with four connected areas:

1. **Equipment & specs** — P0 primary surface, visible from project home.
2. **Stages & deliverables** — later surface for design coordination.
3. **Changes & reviews** — pending selection changes, requested impact dispositions, recent decisions.
4. **Site visits** — supporting field evidence/reconciliation, linked to project equipment.

Project-level filters: discipline, building/area, room, system, status, owner, and source freshness where useful. Do not present every project as a visit or force an engineer through visit creation before lookup.

## Equipment/spec companion

- Search box supports tag, type/model, room, system, and spec terms.
- Table/grouped list shows room/system, equipment tag/type, selected model, key values, approval state, and source/revision summary.
- Detail panel shows current values with units, explicit verified/current state, source document and page/row/region link, last verified date, prior values, change reason, and reviewer.
- Changes compare current and proposed values side by side. Pending proposal never replaces the current approved answer.
- Compact “lookup” mode should fit a second monitor window and remain usable at common desktop sizes; do not implement a separate desktop app before validating demand.
- First release uses tables/lists and source previews/links; drawing overlay is out of P0. Later drawing context can add thumbnail/room highlighting only if file coordinates and drawing revisions can be maintained reliably.

## Stage/deliverable coordination (later P2)

Use a schedule/matrix view: rows are deliverables, grouped by stage and discipline; columns include owner, reviewer, due date, state, blockers, and affected systems/rooms. Include list/calendar/schedule alternatives if users need them. “My work” is an assigned-work list grouped by project/stage/due date, with direct links to the related engineering context. Kanban is not the default view.

## Interaction and states

- Every project list/detail surface has loading, empty, error, success, and access-denied states.
- Show when source is missing, inaccessible, superseded, stale/unverified, or not synchronized.
- Confirm irreversible actions (approve, withdraw, archive) with contextual consequences; preserve history.
- Long imports use preview, explicit row mapping, duplicate review, and visible partial failure recovery.
- Field evidence screens retain explicit local/queued/uploaded/processed/reviewed semantics when the existing visit feature is used.

## Information density and accessibility

Use engineer-readable labels, units, revision dates, and clear hierarchy; avoid hidden hover-only source status. Keyboard access, focus states, responsive behavior, and contrast follow existing project components; exact conformance level is an open NFR to settle before pilot.
