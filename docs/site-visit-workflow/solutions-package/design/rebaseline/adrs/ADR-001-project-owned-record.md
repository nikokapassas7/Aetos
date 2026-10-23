# ADR-001 — Project-owned equipment and specification record

- **Status:** Accepted for design
- **Context:** Current equipment belongs to site visits; user pain centers on repeated lookup of active selections/spec values during design.
- **Decision:** Introduce project-owned equipment/spec records with location/system relationships. Visits reference these records and contribute evidence; they do not own the long-term design selection.
- **Consequences:** Requires additive schema/migration and careful linking of historical visit snapshots. Enables project-wide lookup and future design coordination. Risks duplicate/parallel record burden and requires a verified workflow.
- **Alternatives:** Keep visit-scoped schedule as canonical (does not support design-time project lookup); replace Revit schedule (out of scope and not justified).
