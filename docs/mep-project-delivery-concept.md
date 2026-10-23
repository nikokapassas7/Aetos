# MEP Project Delivery Workspace

## A discussion concept for MEP engineering teams

**The idea:** Give each MEP project a live engineering workspace: a design-side companion for current equipment selections and key specifications, plus a discipline-aware way to organize deliverables, reviews, and engineering tasks. Project managers can assign work through repeatable MEP design stages; engineers can see the current project data that their work depends on. Changes connect that record to affected deliverables, and site observations help keep it accurate.

This is an early concept for discussion, not a claim that every MEP firm has this problem or a commitment to build every feature below.

## The problem to solve

During design, a project’s equipment selections and technical values can change repeatedly. The current answer may be buried in a chain of specification sheets, drawing revisions, submittals, emails, and meeting notes. A designer then has to determine which candidate is current, what values apply, where it belongs, and whether it was approved. That creates search and rework risk, especially when old versions remain easy to find.

The product would maintain a live project engineering record and connect each current value to its source, revision, decision, and location. It would also organize project work around MEP disciplines, deliverables, tasks, dependencies, and review gates. It would complement BIM authoring, email, document storage, and finance tools rather than replacing them.

## The core workflow

A project manager sets up discipline work, deliverables, owners, dependencies, and review gates from an MEP project template. Engineers complete assigned work using the live equipment/specification record as shared context. When a selection or field condition changes, the record is updated with evidence and approval, affected work is flagged, and follow-up tasks go to the right owners.

For example, a CRA selection changes several times. The project workspace displays the approved CRA for each room or system, the key values a designer needs, its drawing/location reference, and the approved source. Older candidates remain in the history as superseded. A search or question such as “Which CRA are we using in this room?” returns the current answer with a source link. If a field observation later finds something different, it becomes a reviewable discrepancy linked to that same equipment record and the deliverables that may need attention.

## Candidate feature set

### The live engineering record — product center

- Project equipment and system register with current approved selections, location, discipline, status, and responsible reviewer.
- Key design values visible in configurable equipment cards (for example capacity, electrical characteristics, airflow, dimensions, model, and applicable performance values).
- Room, floor, system, and drawing/model references so designers can see where selected equipment belongs.
- Source traceability for every important value: specification sheet, schedule, approved submittal, drawing revision, decision, or field observation.
- Clear status distinctions such as proposed, under review, approved/current, rejected, and superseded.
- Revision and selection history showing what changed, when, why, who approved it, and what it replaced.
- Fast search and question answering across the project's approved record, returning concise answers with direct source links and revision context.

### MEP project execution

- Reusable design-stage templates that define typical deliverables, engineering work packages, discipline handoffs, and internal review gates.
- Project-manager assignment of work to engineers by discipline, role, responsibility, and due date.
- Organize work by project stage, system/equipment, and deliverable. Open an engineering package to see its required inputs, current equipment/spec values, linked drawings, predecessor decisions, assigned people, review criteria, and next milestone.
- Show progress in design-oriented views: stage and deliverable schedules, discipline swimlanes, system/equipment views, dependency timelines, and review queues. Use status labels and dates where useful, without making a ticket board the primary way engineers navigate their work.
- Keep tasks attached to the equipment, room/system, drawing, specification, decision, issue, or deliverable they concern rather than as generic checklist items.
- Configurable templates so each firm can adapt its standards; avoid claiming one universal design process for every firm.

### Changes and deliverables

- Link a changed selection, requirement, decision, or site condition to affected rooms, systems, drawings, schedules, calculations, and deliverables.
- Assign the follow-up to an owner with a due date and review status.
- Track design packages, milestones, dependencies, and discipline review/approval.
- Project view highlighting recent changes, unresolved decisions, blocked deliverables, and possibly stale outputs.

### Site visit and reconciliation — supporting capability

- Capture observations, photos, notes, location, equipment association, drawing markup, and upload status.
- Compare observed equipment and field conditions with the current approved project record.
- Surface missing, changed, or conflicting items for engineer review; never silently overwrite approved design information.
- Preserve original values, field evidence, proposed changes, reviewer decisions, and resulting deliverable updates.

### Later extensions

- Visual equipment map over linked floor plans or drawing sheets, with location-aware equipment cards. Start with image/PDF plan references and pins; evaluate native BIM/model integration after workflow proof.
- **Package issue and transmittal:** assemble an approved permit, tender, or other design package; send it to the intended recipient; and record the package contents, document revisions, recipient, issue date, sender, and delivery/receipt status against the project stage and deliverable. Require approval checks and retain an audit trail before issue. Begin with controlled email delivery and logged confirmations; direct authority-portal integrations, electronic signatures, and automated receipt tracking are more complex later extensions.
- Connections to Autodesk Forma/ACC and Revit, Newforma, Outlook, SharePoint, and A&E project ERP systems.
- MEP templates, resource/fee forecasting, AI summaries, and portfolio analytics if firms validate those needs.

## Product boundaries

- Not a replacement for Revit or other design-authoring tools.
- Not a software issue tracker adapted with engineering labels. Engineering work should be navigated through stages, deliverables, systems/equipment, and reviews, with assignments embedded in that context.
- Not a generic accounting, staffing, time-entry, or file-storage system.
- AI may organize information and suggest links or actions; engineers retain approval of technical decisions and issued deliverables.
- Data-center work is one possible starting context, not an assumed target market.

## What we need to learn

1. Which project workflow creates the most repeated coordination or rework in your firm?
2. What tools already handle it well, and where does the process still break down?
3. Which single capability here would help most—and which ones would duplicate existing tools?
4. Who feels the cost when this goes wrong, and who would approve trying a solution?
5. What would a small, safe pilot need to prove?

## How we would measure value

For one selected workflow, compare the current process with a small trial: time to find the current context, time to resolve a change or issue, number of unowned/overdue actions, rework caused by stale inputs, repeat usage on a second project, and willingness to pay.

## Current evidence behind the concept

The concept is partly informed by two mechanical site evaluations the founder worked on. A nine-site data-center evaluation involved significant consolidation of photos, nameplates, old equipment lists, and outdated drawings; some records had to be reconstructed from site photos and drawings posted in equipment rooms. This is firsthand but limited evidence. It does not yet prove that the broader project-coordination problem is frequent or underserved across MEP firms.

## Competitive context and intended distinction

There are established, well-known products adjacent to this idea, so the opportunity should not be described as “there is no project software for engineering firms.” Autodesk Forma Design Collaboration supports shared project data, design packages/timelines, design-change review, and model coordination. Newforma focuses on AEC project information such as email, files, RFIs, submittals, drawing revisions, and workflows. A&E business systems such as Monograph, Deltek, and Unanet cover project planning, budgets, staffing, time, and financial performance.

The intended product distinction is the daily engineering work surface: a live, source-linked schedule/specification view organized around rooms, systems, and equipment, combined with MEP design packages and discipline review workflows. A project manager assigns work within a design stage or deliverable; an engineer opens that work and sees the current approved values, linked source/revision, prior decisions, and related field observations. This is a positioning hypothesis, not a verified competitor gap. Product demos and customer workflow evidence are needed to learn what these platforms already do in practice and where firms still rely on disconnected spreadsheets or manual searching.
