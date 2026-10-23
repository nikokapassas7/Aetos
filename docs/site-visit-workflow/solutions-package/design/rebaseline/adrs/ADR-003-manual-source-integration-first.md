# ADR-003 — Manual import/link before deep integration

- **Status:** Accepted for P0, revisit after pilot
- **Context:** Autodesk/Revit, Newforma, document storage, and ERP products already cover adjacent workflows; native synchronization adds API, permission, conflict, and maintenance burden.
- **Decision:** P0 supports a narrow import and source-link workflow, clearly showing the last verified state. Do not claim native sync or replace existing authoring/PIM/ERP.
- **Consequences:** Fastest way to test lookup and record upkeep; users may reject a duplicate-entry model. Pilot validation must measure this burden and may change the decision.
