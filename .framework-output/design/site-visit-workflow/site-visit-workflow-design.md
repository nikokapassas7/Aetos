# Aetos Flow design — MEP project delivery rebaseline

This design is maintained as separate files under [`docs/site-visit-workflow/solutions-package/design/rebaseline/`](../../../docs/site-visit-workflow/solutions-package/design/rebaseline/). Start at the [design index](../../../docs/site-visit-workflow/solutions-package/design/rebaseline/00-index.md).

Included sections cover solution boundaries, existing stack, project-owned domain and migration, UI, Convex API/data responsibilities, access/security, integrations, workflow states, pilot operations, testing/NFRs, risks, and four ADRs.

The first implementation slice is project-owned equipment/spec records with source/revision/freshness, room/system lookup, explicit human-reviewed change history, and manually confirmed deliverable impact. Stage assignments and visit reconciliation follow as later increments. Native BIM synchronization, ERP/resource planning, transmittal, and a mobile app are not P0.

**Design status:** Draft for internal review; no customer workflow interview has validated this solution. Real project data remains gated by production security/data-policy readiness.
