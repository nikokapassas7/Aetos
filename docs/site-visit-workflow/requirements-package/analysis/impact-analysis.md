# Impact analysis

| Area | Impact | Required response |
|---|---|---|
| Product positioning | Shift from survey workflow to project workspace | Update product concept and staged rollout after requirements package is reviewed; retain site reconciliation as an input capability. |
| Data model | Equipment currently belongs to a visit | Introduce project-owned equipment/spec records and preserve a clear migration path from visit-owned rows. Avoid destructive migration. |
| Access model | Current membership checks cover firm and visit roles | Expand project collaboration carefully; verify reads, writes, evidence, and file URLs against firm and project permissions. |
| UI/navigation | Current project surfaces lead into visits | Project home should foreground live register, stages/deliverables, recent changes, and assigned review work; visit surfaces become one project activity. |
| Design workflow | Current snapshot deliverables are not stage-managed outputs | Add configurable stage/deliverable definitions and accountable review states, linked to current equipment/spec data. |
| Reporting/audit | Existing visit output snapshots offer a precedent | Preserve immutable revision records; add project-wide who/what/when/source history and change impact acknowledgements. |
| AI | Suggestions may be useful for extracting specs from documents | Treat extraction as optional assistance; require source citation and human confirmation; defer if confidence and review UX are not ready. |
| Storage/security | Documents/evidence may include sensitive building systems and client drawings | Resolve retention, customer permission, residency, contracts, and secure-access expectations before real customer data. |
| Existing package and code changes | Large working tree contains prior feature implementation and documentation | Do not reset, clean, or overwrite unrelated changes; scope edits to the feature package and relevant product docs only. |
| Competitive positioning | Adjacent products cover PIM, BIM collaboration, ERP, resourcing, and project finance | Position around the validated hypothesis of active engineering data/selection context plus discipline deliverable coordination; do not claim an empty market. |

## Migration principle

For each existing visit equipment row, retain original visit ID, imported row number, headers/values, evidence associations, and decision history. Migration to a project-level asset must be explicit, deduplicated only through human-reviewable matching, and reversible until validated. Never silently merge rows on tag alone.
