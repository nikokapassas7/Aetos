# Technical NFRs and risk controls

## Non-functional requirements

| Attribute | First-slice requirement | Target status |
|---|---|---|
| Authorization | Every project and source operation verifies firm/project access server-side | Required before protected data; numeric targets not applicable |
| Data integrity | Accepted values and deliverable revisions are traceable, versioned, and not silently overwritten | Required |
| Search usability | Lookup supports project/location/system/tag/type and makes state/source visible | Test with representative records; latency target TBD after baseline |
| Availability | Loading/error states and retryable failures; do not overstate local/server save | Required; uptime target TBD |
| Scale | Bounded, indexed project-scoped reads; test representative project size | Expected firm/project/equipment scale unknown |
| Accessibility | Keyboard/focus/contrast and screen reader semantics use project conventions | Formal conformance target TBD before pilot |
| Auditability | Record who changed/approved what, when, with source/reason/revision | Required; retention period TBD |
| Portability | Project data and source references should be exportable/deletable per agreed policy | Policy TBD before pilot |

## Highest risks and controls

- **Second source-of-truth burden:** make high-value lookup and provenance the first slice; measure upkeep time before stage/task breadth.
- **Stale current data:** show source revision and last-verified state; do not imply synchronization; newer documents create review candidates.
- **Wrong design value:** reviewer approval, units, source reference, supersession history, and visible uncertainty; AI remains proposal-only.
- **Incomplete impact map:** phrase as potentially affected, require owner disposition, and avoid automated “all clear.”
- **Migration loss:** additive model, preserve raw/visit lineage, idempotent migration, ambiguous-match report, test snapshots and rollback.
- **Market overlap:** articulate companion boundary; validate against Autodesk schedules, Newforma PIM, A&E operations suites, and firms' existing spreadsheets.
- **Scope creep:** no broad ERP, BIM authoring, generic task board, or package sending in P0.

## Design acceptance

This package is ready to be decomposed into increments only when the design review resolves which P0 source types are supported, the project equipment identity/migration approach, exact state transitions, unit handling/conflict flow, and authorization mapping for approve/review actions. Production data remains gated by unresolved security and operations decisions.
