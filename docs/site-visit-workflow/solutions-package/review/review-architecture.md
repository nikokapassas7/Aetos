# Design review 1 — Architecture

**Verdict: PASS WITH OBSERVATIONS**

The design keeps current stack and shared backend; a project-owned canonical record aligns with product need and visit evidence remains a linked input. It avoids premature services/integrations and preserves old visit snapshots.

**Observations:** migration from visit equipment to project equipment is the largest architectural risk; the conceptual ERD must be translated into Convex document/index patterns before implementation. Agree exact source storage, access model, stable identity, unit representation, and staged migration/reporting. Search scale and performance are unmeasured; start with bounded project queries and seed realistic data.
