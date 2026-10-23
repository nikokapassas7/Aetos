# Aetos Flow Strategy Validation Session

**Prepared:** October 20, 2026  
**Purpose:** Validate the customer, expensive problem, initial product wedge, differentiation, and evidence needed before expanding the build.  
**Current stage:** Early web foundation; the intended full workflow is described in the PRD and has not yet been validated through pilot results.

## Working hypothesis

MEP engineering firms may need a shared project workspace that keeps engineering work, decisions, documents, changes, field observations, and deliverables connected from project kickoff through handoff. Existing-condition surveys may be one workflow inside that broader project, not the product's central value.

The product owner has limited firsthand evidence: two mechanical site evaluations, one at a data center and one across nine acquired Rogers data centers. In the latter, old equipment lists and drawings required substantial reconciliation and, at times, rebuilding from site photos and posted room drawings. This is useful discovery evidence, but it does not yet establish how often similar problems occur across Quasar or the wider market.

An existing WSP contact reportedly works on site evaluations frequently, but their organization has an internal tool. This suggests internal systems can be a strong substitute and that larger-firm adoption may be difficult; it does not prove there is no external market.

## Proposed session outcomes

By the end, record:

1. The first customer segment and the person who owns the budget.
2. The specific survey job and costly failure to solve first.
3. The current workaround and evidence that the problem is frequent and expensive.
4. The product wedge that customers would choose over existing tools and manual work.
5. The riskiest assumptions and the next customer tests, with owners and dates.
6. A build / narrow / pause decision for the next product slice.

## 75-minute working agenda

| Time | Topic | Prompts | Output |
|---|---|---|---|
| 0–10 min | Define the bet | Which firm, survey type, building, and buyer are first? Who uses it day to day? | One target customer statement |
| 10–25 min | Validate the pain | Walk through the last real survey. What happened before, during, and after? Where was time spent? What was missed, redone, or delayed? | Current workflow and measurable pain |
| 25–40 min | Pick the wedge | Is the urgent job capture, schedule reconciliation, deliverables, or all of the workflow? What would a firm pay to remove? What could be delivered without a native app? | Ranked job and first outcome |
| 40–55 min | Competitor teardown | Compare real workflows, onboarding, exports, offline behavior, evidence traceability, review, and pricing. Which capability is table stakes? Where is an unmet need? | Capability and differentiation map |
| 55–65 min | Test commercial fit | How many eligible projects per year? Who approves spend? What budget is displaced? What price or paid pilot would be a meaningful commitment? | Pricing and buying hypotheses |
| 65–75 min | Decide next evidence | Which assumptions could kill the idea? Who will interview or observe whom by when? What result changes the build decision? | 2–4 validation experiments and decision gate |

## Competitor landscape to investigate

Treat these as alternatives and capability references, not as proof of market traction. Public websites communicate vendor claims; demos and customer interviews are needed to validate actual behavior.

| Product | Competitive role | Capabilities to inspect | Useful questions |
|---|---|---|---|
| [Tagvexa](https://tagvexa.com/) | Closest direct overlap: MEP existing-condition and HVAC equipment surveys | Nameplate extraction with photo/confidence provenance, floor plans, equipment placement, schedule comparison, missing/conflicting findings, engineer review, DXF/project exports, pricing by firm and project volume | Is the core workflow live and reliable? What formats do engineering firms actually need? What does setup require? Can it import an existing equipment register and return the exact deliverable? |
| [Smart Plan](https://smartplan.software/) | Adjacent HVAC contractor survey and equipment-health tool | Nameplate scan, equipment health records, readings/trends, replacement budgets/quotes, integrations alongside dispatch platforms | Do firms doing consulting surveys share this job? Is quoting the real budget owner outcome? Which contractor workflows are materially different? |
| [Thermoseer](https://mimirhvac.com/) | Adjacent HVAC field and asset workflow | Mobile browser workflow, nameplate OCR, CSV import/export, installed asset history, service/engineering features | Does browser-based capture cover the job? What does it leave to engineering consultants? What is the upgrade/displacement path from Excel? |
| [SiteSurvey](https://sitesurvey.app/asset-inspection-software/) | Horizontal asset inspection and repeat-condition workflow | Offline mobile/web capture, asset history, recurring checks, report templates, pricing | Is Aetos solving one-time baseline surveys or recurring inspections? What offline and template patterns are expected? |
| [InspectWrk](https://www.inspectwrk.com/solutions/asset-inspection-software) | Horizontal asset inspection and condition assessment | Offline mobile capture, required photos/readings, sign-off, AI-assisted form fill, closure tasks, reports/integrations | Which structured capture and completion checks are table stakes? What is too broad for the first Aetos segment? |
| Existing practice: Excel/CSV + phone camera + notes + Word/PDF | Primary substitute in many firms, to be verified | Actual schedule templates, photo naming, report assembly, review, quality checks and handoff | What workarounds are already trusted? What artifact must Aetos produce to fit existing delivery? |
| [Autodesk Forma / Revit](https://construction.autodesk.com/workflows/) | Design authoring, model collaboration, coordination and shared project data | Revit worksharing, design packages, model coordination, issues, version/change context | What project information is already managed here? Which cross-discipline workflow remains fragmented outside the model? |
| [Newforma](https://www.newforma.com/) | AEC project information management | Project email search/filing, documents, drawing packages/revisions, RFIs, submittals and field management | Is the gap information capture/search, or engineering-specific work coordination? What is too cumbersome or poorly connected? |
| [Monograph](https://monograph.com/features/project-management) | A&E firm operations and project delivery | Phases, budgets, timelines, staffing, deliverables, time/expense, project financials and forecasting | Is the problem firm profitability/resource planning, or day-to-day technical project execution? |
| [Deltek Ajera / Vantagepoint](https://www.deltek.com/en/products/project-erp/ajera) and [Unanet AE](https://unanet.com/unanet-industry/ae) | A&E ERP / project business management | Project budgets, resource allocation, accounting, time, pipeline and performance reporting | Which systems are already mandatory? Can a product integrate with them instead of replacing them? |

## Capability teardown template

For each competitor, capture evidence from a hands-on trial or demo rather than only its website.

| Job step | What to record |
|---|---|
| Prepare | Import formats, column mapping, duplicates, drawings/plans, asset counts, setup time |
| Capture | Supported devices, seconds/taps per asset, photo/voice/note flow, location context, bulk capture |
| Work offline | What is available offline, how save is confirmed, recovery after app close, retry visibility |
| Extract | Fields by equipment type, confidence/source display, correction effort, failure behavior |
| Reconcile | Match rules, missing/new/changed states, ambiguity handling, human review and audit trail |
| Complete on site | Coverage checklist, inaccessible equipment, pending/failed uploads, handoff between field and office |
| Deliver | CSV/XLSX/DOCX/PDF/DXF, source columns, formatting, photo links/embedding, time to client-ready output |
| Buy and adopt | Published price, limits, onboarding, training, permissions, integrations, data export and exit |

For every claimed feature, mark **observed**, **vendor-stated**, or **unknown**, and note test date and source. Do not scrape behind logins, bypass access controls, or collect personal data. Public pages can be reviewed manually and cited; use vendor demos/trials and customer interviews for non-public details.

## Decision questions

### Customer and job

- Is the first buyer an MEP consulting firm? Which size and project type make adoption feasible?
- What repeatable project workflow creates enough pain to justify a new system: kickoff/handoffs, design coordination, decisions and changes, site observations, document control, or closeout?
- How often are existing-condition surveys a meaningful part of an MEP firm's work? Are the nine Rogers data centers representative or exceptional?
- Who incurs the post-visit labor and who can authorize a purchase?
- Which deliverables and records must remain current across design projects: equipment schedules, drawings, calculations, decisions, meeting notes, RFIs, submittals, site observations, issue logs, or closeout packages?

### Differentiation

- If a competitor already offers nameplate OCR, source-linked fields, schedule comparison, missing/conflicting review, and DXF export, what specific customer need remains underserved?
- Is the advantage a narrower deliverable, stronger workflow fit, faster setup, better field reliability, Canadian project/facility needs, lower cost, or trusted human review? Which is supported by customer evidence?
- Is a dedicated field app required to win, or can a mobile web workflow validate demand first?
- Does the product need to replace an existing platform, or connect workflows currently spread across email, spreadsheets, file stores, BIM, and ERP?
- Can one discipline-specific workflow offer a wedge without attempting to replace Revit, Newforma, or the firm's ERP?

### Economics

- What is the current labor cost per survey, including preparation, site work, reconciliation, quality review, and report cleanup?
- How much is avoidable and how much time would the product add in the field?
- Is project-based or firm subscription pricing aligned to the buying pattern?
- What paid pilot price would demonstrate real commitment rather than polite interest?

## Initial hypotheses to challenge

1. The first target is an MEP engineering firm, and a colleague at Quasar Consulting Group could help explain the workflow and buying context.
2. The product may be a project execution/work coordination layer for MEP firms rather than a site-evaluation product; this remains an untested direction.
3. The most useful starting niche is unclear. Data centers are a candidate because of the user's experience, but the product should not specialize there without repeatable evidence.
4. MEP firms already use capable design collaboration, project-information, and ERP products. A new product likely needs to connect or complement those systems instead of broadly replacing them.
5. The competitive gap, if one exists, may lie in discipline-specific engineering workflow linking project requirements, design artifacts, decisions, site observations, changes, and deliverables—not a generic task board or nameplate OCR alone.

## Proposed validation experiments

| Experiment | Method | Evidence to collect | Decision signal |
|---|---|---|---|
| Quasar workflow interview | Ask the interested contact to walk through one recent design project end to end, from pursuit/handoff through issued design and construction support | Roles, artifacts, systems, stage gates, recurring rework, waits, ownership, workarounds | A recurring, costly engineering workflow gap is confirmed with an owner and outcome |
| Broader workflow interviews | Interview 5–8 MEP PMs, discipline leads, and engineers at firms of different sizes; ask about specific recent projects | Workflow maps, exception cases, tools already paid for, buying authority and dissatisfaction | The same problem appears across firms and is not unique to one employer or project |
| Shadow one active project | Observe or reconstruct a current project using de-identified artifacts and permission | Handoffs, document/version confusion, unresolved decisions, change propagation, field-to-design feedback | A small workflow slice can be made measurably better without replacing core systems |
| Competitor walkthroughs | Trial/demo Newforma, Autodesk Forma/ACC, and one A&E project ERP such as Monograph or Ajera; use Tagvexa for survey-specific comparison | Feature evidence by workflow, setup, integrations, gaps, adoption friction and price | Identify an unmet connective workflow or reject building a broad platform |
| Narrow concierge prototype | Manually coordinate one painful workflow for a consenting firm using their existing tools plus a lightweight overlay | Time-to-resolution, duplicate entry, completeness, decision traceability, willingness to pay | Users repeat the workflow and agree to a paid continuation |

A small sample is directional. Do not translate marketing claims or a few positive interviews into product-market fit.

## Session notes and decisions

Fill this section during the session.

### Target segment and buyer

- Segment: MEP engineering firm (initial hypothesis)
- Discovery contact: former colleague / friend at Quasar Consulting Group (interested prospect, not yet validated buyer)
- User:
- Budget owner:
- Survey type / frequency: Existing-condition surveys were a small portion of the user's firsthand Quasar work; confirm actual firm mix and representative project workflows.

### Job and present-day evidence

- Job to be done:
- Current workflow:
- Measured cost or failure:
- Evidence source:

### Wedge and positioning

- First outcome to sell: Open; test broader project workflow coordination against field-evidence reconciliation.
- Why current alternatives fail:
- Capabilities to adopt as table stakes:
- Differentiator supported by evidence:

### Commercial hypothesis

- Buying model:
- Price / paid pilot hypothesis:
- Proof of commitment:

### Decision and actions

- Decision: build / narrow / pause / pivot
- Assumptions that could invalidate the decision:
- Action | Owner | Due date | Success threshold:

## Concept to bring to a potential design partner

This is a discussion concept, not a product commitment or feature promise. It is designed to give a former colleague something concrete to react to without asking them to map their whole organization.

### Working concept: MEP Project Delivery Workspace

A project-centered layer for MEP engineering teams that connects the current brief, design deliverables, decisions, coordination issues, site observations, changes, and handoff records. It complements the firm's authoring, email/document, and financial systems rather than replacing Revit, Outlook, Newforma, or the ERP.

**Illustrative promise:** “Keep the current engineering context and next action clear across the project—so field findings, design decisions, document revisions, and deliverables do not have to be reconstructed from disconnected threads and folders.”

This promise is intentionally a hypothesis. It should not be presented as a proven Quasar pain point.

### Candidate feature set, prioritized for discussion

| Priority | Capability | What it would do | Why it belongs in the concept | Proof still needed |
|---|---|---|---|---|
| Core | Project brief and scope baseline | Capture goals, constraints, disciplines, owners, assumptions, exclusions, milestones, and source documents | Establishes a shared starting point and makes changes legible | Which brief/scope artifacts exist and who maintains them? |
| Core | Deliverable and stage tracking | Organize design packages, reviews, submission dates, dependencies, owners, and status by discipline | Makes project execution visible beyond generic task boards | Do firms already track this well in ERP/PM tools? |
| Core | Decision and assumption register | Record a decision, rationale, approver, date, affected systems/documents, and superseded decisions | Helps prevent teams repeating old discussions or designing from stale assumptions | How are technical decisions currently captured and retrieved? |
| Core | Issue, risk, and action log | Assign owner, due date, severity, linked discipline/deliverable, status, and resolution evidence | Connects blockers to accountable work and project outcomes | What is duplicated in ACC, Newforma, email, or spreadsheets? |
| Core | Document and revision context | Link files/drawings/models to the project, discipline, issue, decision, and deliverable; show current/superseded status and transmittal history | Addresses stale drawings and hard-to-find project context without becoming a file store first | What repositories and version controls are standard? |
| Core | Meeting and correspondence capture | Turn meeting minutes and selected emails into linked decisions/actions with clear human confirmation | Reduces manual copying across notes, email, and trackers | Which communications can be integrated safely and with user trust? |
| Core | Change impact workflow | When scope, field conditions, or design assumptions change, identify affected deliverables, decisions, owners, and due dates | Makes the cost of changed inputs visible | How often does this happen and how is impact currently assessed? |
| Core | Project home / health view | Show next milestones, overdue decisions, blocked deliverables, open risks, recent revisions, and ownership gaps | Gives PM and discipline leads a quick operational view | Which roles need which signals and cadence? |
| Supporting | Site visit and observation module | Capture photos, notes, location, room/equipment association, drawing markup, and upload state; link findings to issues/design changes | Retains the valuable evidence workflow as part of ordinary project delivery | Are site visits common enough and what tools are currently used? |
| Supporting | Equipment / asset register reconciliation | Import schedules, compare observed data, preserve source values and evidence, and generate reviewed change lists | Directly addresses the Rogers data-center rework example | How often does schedule maintenance matter outside retrofit/assessment projects? |
| Supporting | Discipline templates | Starter workflows and checklists for mechanical/electrical/plumbing deliverables, reviews, commissioning/site observations, and closeout | Provides MEP-specific structure without hard-coding one building type | Which templates generalize across firms and building types? |
| Later | Resource and fee forecasting | Connect deliverables and scope changes to planned hours, capacity, and fee/budget risk | May extend into firm operations if it is a primary unmet need | High overlap with Monograph, Deltek, and Unanet; validate before pursuing |
| Later | Revit/ACC, Newforma, Outlook, SharePoint, ERP integrations | Sync references, status, issues, and links to existing systems | Adoption likely depends on fitting the installed toolchain | Which integrations are technically and commercially feasible? |
| Later | AI project assistant | Search approved project material, summarize changes/meetings, draft action candidates, and cite sources | Could reduce information retrieval effort while preserving traceability | Security, accuracy, permissions, and customer value need proof |
| Later | Portfolio analytics | Compare project health, repeated blockers, estimate-vs-actual patterns, and common change causes | Could help practice leaders improve delivery | Requires consistent structured data across many projects |

### Deliberate product boundaries for the first concept

- Do not propose a generic replacement for accounting, time entry, staffing, email, file storage, or BIM authoring.
- Do not promise “one perfect tool for every MEP firm.” Start with one recurring workflow and integrate with the systems firms already depend on.
- Do not assume data centers are the target segment. Use the Rogers example to illustrate stale records and field-to-design reconciliation, then test whether the same workflow appears in other building types.
- Keep engineering judgment with qualified people. AI can find, summarize, and propose; people approve technical decisions and issued deliverables.

### A low-burden way to introduce it

Show a one-page concept and say that it is an early idea informed partly by past project experience. Ask for a quick reaction to the proposed workflow, not a tour of confidential systems or a commitment to pilot. Offer a short 20-minute conversation and make it easy to decline. Avoid sharing Quasar or Rogers materials, project records, drawings, photos, or non-public details without explicit permission.

Possible questions for the conversation:

1. Does the project-workspace concept resemble a real recurring headache, or is it solving a problem your current systems already handle?
2. Which one of these would be most useful: deliverable/decision tracking, document/revision context, change impact, or field observations linked back to design?
3. What would you remove because it duplicates tools people already use?
4. If one workflow were made much easier, which role would care enough to sponsor it?
5. What would you need to see before this was credible enough to try on a small, non-sensitive project?

### One-page concept summary

**For:** MEP project managers and discipline leads coordinating design work across mechanical, electrical, plumbing, and external partners.

**Problem hypothesis:** Equipment selections and technical values may change repeatedly and become difficult to distinguish from superseded candidates across spec sheets, submittals, drawings, email, and meeting notes. Designers need a quick, trusted way to find what is currently approved for a room or system and where that answer came from.

**Concept:** An MEP project workspace combining a design-side live schedule/spec view with discipline-aware project execution. It keeps current equipment and specification values by room/system linked to sources and revision history, while project managers assign work through configurable design stages, deliverables, and review steps. Changes and field observations connect back to affected records and tasks. Existing systems remain authoritative for BIM authoring, email, files, and finance where customers need them.

**First wedge to test:** Pair a live, source-linked equipment/specification view with one configurable MEP design-workflow template: deliverables, task assignments, dependencies, and discipline review gates. Site reconciliation and change impact keep this workspace current.

**Why this wedge is only a candidate:** It reflects the user's firsthand experience searching through repeatedly changing equipment selections and reconciling stale records, but no cross-firm evidence has established that this need is frequent, underserved, or budget-worthy.

**Success to measure in a pilot:** Less time finding current context; fewer unowned or late actions; faster resolution of project changes; fewer deliverable revisions caused by stale inputs; users continue on a second project; a buyer agrees to pay.
