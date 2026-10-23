# Integration design

## P0 — no external synchronization dependency

- Reuse the existing CSV equipment import as a bootstrap path, with preview/mapping/error reporting.
- Store source documents in current Convex storage or an approved project storage service only after file limits, access, retention, and supported formats are verified.
- Allow a source citation/link and source revision/date. Clearly label manual links/imports as not synchronized.
- Do not require Autodesk, Revit, Newforma, SharePoint, or ERP credentials for first P0 value.

## Candidate integration order (only after pilot evidence)

1. **Autodesk/Revit/ACC:** highest strategic relevance because equipment schedules may already be model-linked. Evaluate read-only schedule exchange or change signals before bidirectional sync. Require model/source ID, revision, permissions, failure semantics, and conflict resolution.
2. **Document storage/PIM (SharePoint, Autodesk Docs, Newforma):** source selection and authenticated links; evaluate preserving customer permissions rather than copying every file.
3. **Email/transmittal:** later only if issue-package workflow is validated; use explicit approved package and delivery receipts.
4. **ERP/resource platforms (Deltek, Monograph, BQE, others):** out of initial scope. Link project IDs or export summaries only if a firm specifically requires it.

## Integration decision gate

Before selecting an external integration, obtain a pilot user’s representative project source and confirm: frequency of need, supported API/export, authorization/token lifecycle, tenant/security model, data ownership, rate/volume limits, vendor fees/terms, failure support burden, and a credible alternative if disconnected. Do not infer demand from competitor product pages.

## Failure behavior

External unavailability cannot hide the last imported/verified state. Show the source, imported revision, last successful check, and connection status separately. Failed refresh never silently replaces approved values. Conflicting newer content creates a review item.
