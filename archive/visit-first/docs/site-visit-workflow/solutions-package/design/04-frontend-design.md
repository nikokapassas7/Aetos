# 4. Frontend design

## 4.1 Approach and baseline

Extend the current Next.js App Router app in `apps/web`. Keep route-specific pages in `src/app`, shared primitives in `src/components/ui`, and feature-only components close to their routes until reuse is real. Screens use the generated typed Convex API for shared data. Client-side state is for transient form/input/filter state only; it is not an authorization boundary or a substitute for durable records.

Baseline versions: Next.js 16.3.8, React 19.3.0, TypeScript 5.9.3, Tailwind CSS 4.3.3, Convex 1.46.0. Follow current UI patterns and the `@/` alias. Do not add a new state library, form library, or component package without a demonstrated need.

## 4.2 Route map (proposed)

| Route | Screen responsibility | Access |
|---|---|---|
| `/sign-in` | Customer sign-in and recovery entry (provider/configuration TBD) | Public entry; never load customer records before authenticated identity is established. |
| `/` | Work overview and attention-needed summary | Authenticated firm member; data filtered and authorized by Convex. |
| `/projects` | Authorized project list and search | Authenticated member with project-read permission. |
| `/projects/[projectId]` | Project details and its visits | Convex verifies firm and project access. |
| `/visits/new` | Create a project visit and assign its single lead | Authorized lead engineer. |
| `/visits/[visitId]` | Visit overview, readiness, ownership, and navigation | Firm owner/administrator or assigned lead engineer; access enforced by Convex. |
| `/visits/[visitId]/prepare` | Equipment-list intake and preparation gaps | Firm owner/administrator or assigned lead engineer. |
| `/visits/[visitId]/review` | Evidence list, unresolved matches, suggestions, and review actions | Assigned lead engineer. |
| `/visits/[visitId]/deliverables` | Schedule/report completion, review state, and publication | Assigned lead engineer; publish action requires server validation. |
| `/firm` and `/firm/members` | Workspace and member/access management | Firm owner/administrator, subject to server permission checks. `/projects` is also available to firm owners/administrators for cross-firm-role workflow testing. |

Routes are a design proposal, not a commitment to create every page in one increment. URL parameter identifiers are untrusted input; each Convex operation rechecks access.

## 4.3 Data, UI, and form state

| State | Owner / mechanism | Rules |
|---|---|---|
| Shared firm/project/visit/equipment/evidence/deliverable records | Convex reactive queries and mutations through generated API | Server is authoritative; use loading, error, empty, and success states. |
| Identity and member permissions | Selected auth provider plus Convex membership queries | Never infer from a display name or locally stored role. Hide unavailable actions for clarity, while backend rejects unauthorized calls. |
| Form drafts (preparation, edits) | React component/form state | Preserve user input on validation errors; server validates all persisted fields. Draft autosave policy is a separate decision. |
| Search, filter, selected tab | URL query parameters where useful; otherwise React state | No customer records are embedded in URLs. Filters remain within authorized result sets. |
| Local evidence queue | Not part of current web UI; future field app only | Must use a durable device store; do not imply that web session state can preserve offline field evidence. |

## 4.4 Backend integration and errors

Use Convex's generated typed client and standard query/mutation/action patterns. Do not add a custom REST proxy or Next.js route unless an external callback/platform integration requires one. Show operation-specific errors and a clear retry/recovery action where safe; never expose private record existence through error wording. Refetch/reactive updates come from Convex; do not invent stale-time values.

## 4.5 Authentication, authorization, and environment

- Convex Auth is the planned approach, but dependencies/configuration are not present. The sign-in design must be validated during the authentication implementation increment.
- Store only provider-supported session material; do not copy tokens into localStorage or logs. Exact cookie/session strategy is provider-dependent and must be settled against current Convex Auth guidance during implementation.
- UI route checks are for navigation and usability. Convex enforces identity, firm membership, assigned-visit access, and action permissions on every request.
- Environment variables include public deployment URL only where required by the client and server-only secrets in deployment configuration. Never commit or display secret values. Development, preview, and production must use isolated backend deployments.

## 4.6 Accessibility, browser support, and responsive behavior

Current supported browsers and conformance target are undecided. Before pilot, select the browser/device matrix and accessibility standard with pilot engineers (NFR-A11Y-01). Design keyboard navigation, focus return after dialogs, clear form labels, semantic status messages, and non-color evidence-state cues as baseline interaction practices; verify them against the selected target. The web app is for preparation/review; on-site phone capture is reserved for the future field client.

## 4.7 Frontend verification and performance

Use the existing Playwright 1.63.0 browser setup for the core visit journey as it becomes data-backed: sign-in, empty workspace, project/visit preparation, validation errors, evidence-state display, suggestion correction, and publication guards. Add focused component/logic tests only where they add coverage beyond the E2E path. No numeric performance target is invented; measure the representative workflows after hosting and data size are selected (NFR-PERF-01/02).
