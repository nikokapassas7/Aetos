# Review 6 — Implementation leakage

**Verdict: PASS WITH OBSERVATIONS**

Most requirements specify user outcomes and product rules rather than UI or code construction. A few project constraints mention Convex and generated APIs because repository guidance makes them binding for implementation; these belong in design traceability, not as user-visible product promises.

**Observation:** Keep UI form, schema, endpoint, and integration specifics in the design package. Requirements only require outcomes, access, and data behavior.
