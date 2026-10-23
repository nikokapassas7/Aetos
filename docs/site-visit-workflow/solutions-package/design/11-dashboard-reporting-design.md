# 11. Dashboard and reporting design

## 11.1 Lead engineer work overview

| Information | Source | Presentation | Refresh |
|---|---|---|---|
| Visits by work stage | Authorized Convex visit records and derived completion facts | List grouped or filterable by preparation, field evidence, review, and deliverables; exact persistent state labels remain open | Convex reactive query |
| Needs attention | Missing/invalid preparation fields, failed/pending transfer, unresolved evidence match, unreviewed suggestion, incomplete deliverable | Clear task list with a direct link to the affected visit/item | Convex reactive query; no invented polling interval |
| Visit ownership | Visit lead membership | Lead name/avatar label and firm context | Convex query |
| Evidence progress | Evidence lifecycle and association records | Separate counts for server-confirmed, queued/failed, unreviewed, unresolved; never combine into one ambiguous “captured” total | Convex reactive query |
| Deliverable state | Current schedule/report revisions | Separate In Review and Published indicators with official revision/time | Convex query |

Do not show fabricated project names, metrics, or user accounts once customer mode is available. Keep sample preview content visibly marked until data-backed replacement. Pilot KPI values and targets are established during the pilot; do not show business-performance claims in the dashboard before validated data exists.

## 11.2 Firm administrator view

The first administrator dashboard focuses on workspace completion: firm profile status, member list, pending membership/access actions, and links to manage access. It does not show survey evidence, report content, or engineer-only decisions unless a later explicit permission is approved.

## 11.3 Schedule/report output

The schedule and site-visit report are versioned outputs derived from reviewed equipment observations and evidence provenance. The page shows their readiness, review status, approval owner, and official published revision. Export file types, branding, schedule columns, report sections, recipient, and download/access control require representative customer examples and remain open. The recommended design publishes them together as a paired package (see workflow rules).

**Trace:** requirements Views and Dashboards §7; FR2–FR6; FR5.1.1–4; BR-SVW-011–014; NFR-UX-01.
