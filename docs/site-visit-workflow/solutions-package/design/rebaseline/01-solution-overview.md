# Solution overview

## Design goal

Extend Aetos Flow into a project-centered MEP design companion: engineers open a project, look up the current equipment and specification values by room/system/equipment, inspect source and approval context, and follow changes to design deliverables. Keep Revit/CAD and firm operations tools in place.

## First vertical slice

1. A project has persistent equipment independent of visits.
2. Equipment has location/system context and a small set of typed specification values.
3. Values are linked to imported rows or source documents with revision/date and source location where known.
4. A compact searchable table/detail view shows status, source, and history.
5. A user proposes a value/selection change; a permitted reviewer accepts/edits/rejects; approved history is immutable.
6. A change can link to a deliverable with a human disposition.
7. Existing visit/evidence records remain intact and may be linked to project equipment after an explicit reconciliation step.

## Product boundary

Aetos Flow owns curated project equipment/spec values, their provenance/approval history, and thin stage/deliverable coordination. Revit/CAD remain design authoring systems; Newforma/Autodesk Docs/SharePoint remain candidate document systems; Deltek/Monograph/BQE remain firm financial/resource systems. P0 links or imports source material and does not claim live synchronization.

## Architecture principles

- Extend the current Next.js/Convex boundary; keep shared rules and firm/project permissions in Convex.
- Preserve existing visit snapshots as historical records. Add project-owned entities; do not mutate past reports during migration.
- Use explicit current/proposed/superseded states and append-only decision history.
- Show source freshness honestly; “curated” or “linked” is not “synced.”
- Defer general-purpose task board, mobile app, and integrations until current record is proven useful.

## Delivery risks

The key risk is maintaining a second source of truth. P0 should favor curated high-value parameters and import/link workflows, expose last-verified status, and test upkeep effort with representative data before adding task/workflow breadth.
