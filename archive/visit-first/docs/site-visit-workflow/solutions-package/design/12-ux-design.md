# 12. UX design

## 12.1 Visual direction

Follow the existing Aetos brand foundation in `docs/brand-foundation.md`: calm, precise, premium engineering workspace; Aegean blue for actions, warm limestone surfaces, deep navy text, and distinct semantic state colors. Continue the system sans-serif stack, measured typography, spacious layouts, and fine borders. The current CSS is an initial application, not a finalized design system; check contrast before release. Keep messages concrete and never imply an upload, review, or approval has happened when it has not.

Use existing UI primitives and Tailwind CSS 4.3.3. Do not add a component system. Keep a consistent page shell with firm context, task-focused navigation, breadcrumbs on project/visit detail, and a main content region.

## 12.2 Interaction principles

- Lead with the engineer's next useful task, not broad vanity metrics.
- Show work and ownership clearly; keep evidence close to the equipment/visit context.
- Make pending, failed, unmatched, unreviewed, In Review, and Published visually/textually distinct. Do not rely on color alone.
- Preserve user input on recoverable errors; explain the problem and next action in plain language.
- Ask for explicit confirmation before publication and identify exactly which schedule/report revision will become official.
- Keep firm-administration screens separate from survey detail; do not imply administrators can access survey content.
- Confirm destructive deletion/export actions only after lifecycle policy grants such actions.

## 12.3 Main user flows

### Prepare a visit

1. Select an authorized firm/project or create a project.
2. Create the visit and confirm the single lead engineer.
3. Add/import existing equipment information.
4. Review invalid or incomplete rows and fix them before commit.
5. Show which preparation tasks remain; do not call a visit field-ready until required inputs are satisfied.

### Review evidence and suggestions

1. Open the visit and see server-confirmed, pending/failed, unmatched, and reviewed evidence separately.
2. Open an evidence item with capture/source context and related equipment/location.
3. If association is uncertain, leave it unmatched or location-associated; the engineer makes the link.
4. Review each suggestion against its source evidence; accept, change, or reject explicitly.
5. Preserve the decision and show the resulting record status.

### Complete and publish deliverables

1. Complete schedule and report from reviewed data.
2. Show missing requirements and evidence gaps.
3. Enter **In Review**, inspect both deliverables, and correct issues.
4. Review a clear confirmation that the paired schedule/report revision will become official.
5. Publish atomically; if validation or save fails, neither deliverable is shown as published.
6. Later correction creates a new revision while preserving the prior official output.

### Manage the firm

1. Owner/admin sets workspace information.
2. Owner/admin invites/manages members using the selected identity approach.
3. Show roles and access consequences; do not expose visit details from the member page.

## 12.4 Responsive/accessibility boundary

The browser/device support matrix and accessibility conformance target are undecided. The web UI should remain usable at common laptop/tablet widths and reflow gracefully, without designing the web view as the field-capture experience. Agree a tested browser matrix and standard before pilot. Use semantic headings, keyboard-accessible controls, visible focus, readable validation, announcements for state changes, and textual state labels pending formal target selection (NFR-A11Y-01).

## 12.5 Prototype distinction

The existing home page contains illustrative sample projects. Until authenticated data-backed routes are implemented, make sample content explicitly identifiable as a preview; do not suggest firm workspace, projects, accounts, or visits are persistent records.

**Trace:** FR2–FR5; Views/Dashboards §7; NFR-UX-01/02; NFR-A11Y-01; brand foundation; BR-SVW-005–014.
