# Aetos Flow design — MEP project delivery rebaseline

**Status:** Draft design for the first implementation slice; derived from a conditional requirements GO.  
**Architecture baseline:** [Current architecture](../../discovery/architecture-baseline.md)  
**Requirements:** [Requirements index](../../../requirements-package/requirements/00-index.md)  
**Design tracking:** [Change tracker](change-tracker.md)

## Design sections

| File | Scope |
|---|---|
| [01-solution-overview.md](01-solution-overview.md) | Product slice and architectural boundaries |
| [02-technology-stack.md](02-technology-stack.md) | Current stack and dependency posture |
| [03-domain-architecture.md](03-domain-architecture.md) | Domain model, migration, and context boundaries |
| [04-frontend-design.md](04-frontend-design.md) | Project workspace, fast equipment lookup, stage views |
| [05-backend-data-api.md](05-backend-data-api.md) | Convex data domains, query/mutation responsibility, API patterns |
| [06-security-design.md](06-security-design.md) | Identity, authorization, files, audit |
| [07-integration-design.md](07-integration-design.md) | Import/source links now; external integrations later |
| [08-workflow-design.md](08-workflow-design.md) | Changes, reviews, deliverables, site reconciliation |
| [09-operations-and-deployment.md](09-operations-and-deployment.md) | Development, pilot gates, production readiness |
| [10-testing-and-quality.md](10-testing-and-quality.md) | Incremental automated and human verification |
| [11-nfr-and-risks.md](11-nfr-and-risks.md) | NFR decisions and carried risks |
| [adrs/README.md](adrs/README.md) | Architecture decisions and rationale |

## First build boundary

Build project-owned equipment/spec records, curated/imported source links, room/system lookup, approval/history, and explicit link to potential deliverable impacts. Design stage assignment, visit reconciliation, and package transmittal as later increments. All data remains synthetic/redacted until production access and data-policy gates clear.
