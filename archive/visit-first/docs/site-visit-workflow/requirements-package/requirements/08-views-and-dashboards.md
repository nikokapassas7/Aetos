# 7. Views & Dashboards

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

> **Part of:** [Aetos Flow — Site visit workflow enhancement spec](../../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)

This section defines the information users need and how it should be grouped. It does not specify layouts, styling, or final navigation design.

## 7.1 Information areas

| Area | Information and purpose | Who needs it |
|---|---|---|
| Home / work queue | Visits needing preparation, evidence review, completion, or publication; clear next action and current workflow state. | Lead engineer; firm-specific information only |
| Projects | Firm projects and their site visits, with enough context to open the correct work. | Authorized firm members; detailed visibility follows the permissions matrix |
| Site visits | Visit owner, project/site context, current state, and preparation/completion needs. | Assigned lead engineer and authorized firm roles |
| Evidence review | Photos/notes with equipment/location context, source, transfer state, processing state, and review decision. | Assigned lead engineer |
| Reports and exports | Equipment schedule and report in review or published state. | Lead engineer and any other role explicitly authorized later |
| Team access / firm settings | Firm workspace and member access management. Subscription information may be shown after billing decisions. | Firm owner/administrator |

## 7.2 Dashboard views by role

### Lead engineer work queue

**Key measures and status indicators:**

- Visits by confirmed workflow state, including **In Review** and **Published** as distinct states.
- Visits with preparation information, evidence, or review work that needs attention.
- For a visit in the field, evidence counts by server-confirmed upload state; a web view must not confuse local-only evidence with uploaded evidence.

**Primary information:**

- Project/site and visit identifier/name (exact fields to be decided).
- Assigned lead engineer.
- Current visit state and last relevant activity.
- Outstanding preparation, evidence, or review issues when available.

**Primary actions:**

- Open or prepare a visit.
- Continue evidence review.
- Complete, review, or publish deliverables when the visit is ready.

The current sample counts and status labels are not final product requirements.

### Firm owner/administrator workspace view

**Primary information:**

- Firm workspace identity.
- Member accounts and their access state.
- Subscription information only once the billing approach is decided.

**Primary actions:**

- Set up the firm workspace.
- Add, remove, or manage member access according to the final permission rules.

Engineering records and suggestions are not administrator work by default.

## 7.3 List views

| List | Minimum useful information | Notes |
|---|---|---|
| Projects | Project/site label, associated visits, and enough context to distinguish projects. | Exact site/project fields and display of sensitive location data remain open. |
| Site visits | Project/site, lead engineer, current state, and next unresolved action or issue. | Exact status vocabulary beyond **In Review**/**Published** remains open. |
| Evidence | Photo/note preview or description, source, associated visit, equipment/location association, transfer/processing/review state. | Do not imply service storage from device-only state. |
| Equipment records | Equipment identifier/description, observed or imported values, source evidence, review status, and **Not Observed** distinction. | Required equipment fields remain open pending sample equipment lists. |
| Deliverables | Schedule/report name, visit, **In Review** or **Published** state, and published identification/date when available. | Output format and revision/version information remain open. |
| Firm members | Member identity, role/access state, and firm association. | Sign-in/invitation method and detailed roles remain open. |

## 7.4 Filter and sort needs

| Entity | Useful filters/search | Default ordering |
|---|---|---|
| Projects | Search by project/site label; restrict results to authorized firm data. | To be selected during design based on common work pattern. |
| Site visits | Filter by confirmed state and attention needed; search by project/site. | Visits needing action first is a design candidate, not a confirmed rule. |
| Evidence | Filter by transfer/review state, equipment association, and unresolved items. | Most recent first is a design candidate; validate with pilot engineers. |
| Firm members | Search by member and filter by access state/role. | To be selected during design. |

## 7.5 Open information-architecture decisions

Final navigation, exact statuses, visibility of firm-wide versus assigned visits, due-date/scheduling information, searchable fields, sensitive location display, and default sort order are for design after the representative workflow and permission rules are finalized.
