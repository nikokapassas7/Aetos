# Project home and Projects list: plan (INC-011 to INC-014)

**Status:** Proposed plan, 2026-11-07. Not built. Needs Niko's OK on the open questions before INC-012.
**Asked by:** Niko, 2026-11-07: "we are being too site visit centric ... the project home should be a proper project home screen that shows a project summary, a timeline at the top like a bar that shows deadlines (permit, tender, IFC, site visits)."
**Source of truth:** [docs/product-direction.md](../../../../docs/product-direction.md). This plan applies it to the screens: the project record and its delivery come first, site visits are supporting work (capability area E, P3).

## 1. The problem today

What the code shows now (checked 2026-11-07, commit 839615f):

- **Projects list** (`apps/web/src/app/projects/projects-workspace.tsx`): each project card has one big button, "Open equipment register", then a "SITE VISITS" heading, the list of visits, and a "New visit title / Add visit" form. Half of every card is about site visits. Nothing says what stage the project is in, what is due, or what needs attention.
- **Project page** (`/projects/[id]`, `project-register.tsx`): this is the equipment register. A row of six text links (Import, Changes, Impact, Delivery, Issues, Lookup), then an "Add equipment" form, then the equipment list. There is no summary of the project.
- **Deadlines:** the backend has no project-level dates at all. The only dates are deliverable due dates (`projectDeliverables.dueDate`, INC-007) and the date an issue package was sent (`projectTransmittals.sentAt`, INC-010). Stages have no dates. Site visits have no scheduled date. There is nothing for permit, tender or IFC.

Everything INC-005 to INC-010 built (change review, impact, stages, readiness, issue packages) is already behind those small text links. The home screen should bring it to the front.

## 2. Decisions taken in this plan (Niko can overrule)

1. **`/projects/[id]` becomes the project home.** The equipment register moves to `/projects/[id]/register`. Old links keep working through a redirect for one release.
2. **Every project screen gets the same tab bar:** Home, Register, Changes, Delivery, Issues, Site visits. Impact and Lookup stay reachable from inside Changes and Register (they are views of those), so the bar stays at six tabs.
3. **"Set up site visit" is a small outline button at the top right of the project home**, next to the project title. It opens a small dialog (title, optional planned date). Site visits get their own tab and page; they leave the Projects list completely.
4. **Milestones are a new, simple, manual list per project** (kind, name, date, done/not done). No Gantt chart, no dependencies between milestones, no automatic scheduling. This matches the requirements note "optional simple project milestones; defer predictive schedule" (prioritised feature list, item F7).
5. **The timeline bar shows milestones and planned site visits only.** Deliverable due dates are too many to fit on a bar; they appear in the "Coming up" list under it instead.
6. **The home only reads data the other screens already own.** It never becomes a second place to edit changes, deliverables or packages. Each card links to the screen that owns the work.
7. **Dates are stored as plain calendar dates (`YYYY-MM-DD`),** the same as deliverable due dates today, so there are no time-zone surprises.

## 3. Project home: what it shows

Top to bottom:

| # | Section | What it shows | Data source | Exists? |
|---|---|---|---|---|
| 1 | Header | Project name, site, project number and client (if set), current stage name, small "Set up site visit" button and "Edit details" | `projects`, `projectStages` + readiness | Name/site yes. Number/client no (INC-014) |
| 2 | Timeline bar | Horizontal bar from project start to last milestone. Today marker. Diamonds for milestones (Permit, Tender, IFC, Client review, Stage end, Other), circles for planned site visits. Past = filled, missed = red outline, done = green tick. Click a marker for details. "+ Milestone" at the end | New `projectMilestones`; `siteVisits.plannedDate` | No (INC-012) |
| 3 | Key numbers | Four tiles: Equipment items (and how many have approved specs), Changes waiting for review, Deliverables overdue, Open impacts needing an answer | `projectRegister.list`, `projectChanges.queue`, `projectReview.readiness`, `projectImpact.summary` | Yes |
| 4 | Stage readiness | One row per stage: name, required deliverables accepted (e.g. 3 of 5), Ready / Not ready, top 2 reasons, link to Delivery | `projectReview.readiness` | Yes |
| 5 | Needs attention | Short list, max 6: changes waiting on me, deliverables overdue or returned, open blockers, unanswered impacts. Each item links to its screen | `projectChanges.queue`, `readiness` reasons, `projectImpact.summary` | Yes |
| 6 | Coming up (next 30 days) | Milestones, planned visits and deliverable due dates, in date order | milestones + visits + `projectDeliverables.dueDate` | Partly (deliverables yes) |
| 7 | Equipment register card | Count by discipline, last import date, "Open register" and "Import schedule" links. No add-equipment form on the home | `projectRegister.list`, `projectImports` | Yes |
| 8 | Recent activity | Last 10 events across the project: change decided, deliverable submitted or accepted, package issued, import done, visit reconciled | Event tables from INC-002 to INC-010 | Tables yes, combined query no (INC-014) |
| 9 | Issue packages | Last issued package, its purpose and date, link to Issues | `projectTransmittals.packages` | Yes |

The "Add equipment" form moves to the Register tab only.

### Wireframe (desktop)

```
┌────────────────────────────────────────────────────────────────────────────┐
│ Projects / 357 King St Fit-out                                             │
│                                                                            │
│ 357 King St Fit-out                         [ Edit details ] [+ Site visit]│
│ 📍 357 King St · P-2041 · Client: Northgate Properties                     │
│ Stage: Design development                                                  │
│                                                                            │
│ Home | Register | Changes | Delivery | Issues | Site visits                │
├────────────────────────────────────────────────────────────────────────────┤
│ TIMELINE                                                   [ + Milestone ] │
│  Sep        Oct        Nov        Dec        Jan        Feb        Mar     │
│  ●──────────◆──────────┃──○───────◆──────────────────────◆──────────◆      │
│  Visit 1   Concept    today Visit 2  Permit              Tender      IFC   │
│  ✓ done    ✓ done        Nov 18   Dec 05               Feb 02     Mar 20   │
├──────────────┬──────────────┬──────────────┬───────────────────────────────┤
│ 142          │ 4            │ 2            │ 3                             │
│ equipment    │ changes to   │ deliverables │ impacts need                  │
│ (118 approved)│ review      │ overdue      │ an answer                     │
├──────────────┴──────────────┴──────┬───────┴───────────────────────────────┤
│ STAGE READINESS                    │ NEEDS ATTENTION                       │
│ Concept            2/2  Ready ✓    │ • AHU-03 airflow change waits on you  │
│ Design development 3/5  Not ready  │ • Cooling layout plans overdue (Nov 3)│
│   - Cooling layout overdue         │ • Blocker: riser clash, Level 4       │
│   - 2 impacts unanswered           │ • 3 impacts need an answer            │
│ Construction docs  0/2  Not ready  │                         See all →     │
│                     Open delivery →│                                       │
├────────────────────────────────────┼───────────────────────────────────────┤
│ COMING UP (30 days)                │ EQUIPMENT REGISTER                    │
│ Nov 18  Site visit 2 (planned)     │ Mechanical 96 · Electrical 31 ·       │
│ Nov 21  Equipment schedule due     │ Plumbing 15                           │
│ Dec 05  ◆ Permit submission        │ Last import: Oct 28                   │
│                                    │ [Open register] [Import schedule]     │
├────────────────────────────────────┴───────────────────────────────────────┤
│ RECENT ACTIVITY                                                            │
│ Today   Reviewer approved CH-12 (FCU-07 capacity)                          │
│ Nov 6   Issue package #2 "Client review set" logged as sent                │
│ Nov 4   Visit 1 reconciled: 3 proposals sent to change review              │
└────────────────────────────────────────────────────────────────────────────┘
```

On a phone the timeline becomes a horizontal scroll and the cards stack in this order: timeline, key numbers, needs attention, coming up, readiness, register, activity.

### Empty project (just created)

The timeline shows a dashed bar and "Add your first milestone: permit, tender or IFC". Key numbers show zeros. Stage readiness shows "No stages yet. Start from a template" linking to Delivery (INC-007 templates). This makes the first steps obvious without pushing site visits.

## 4. Milestones and deadlines: the data

### What exists

| Date | Where | Used for |
|---|---|---|
| Deliverable due date | `projectDeliverables.dueDate` (string) | Overdue reasons in readiness, My work |
| Package sent date | `projectTransmittals.sentAt` | Transmittal log |
| Package purpose | `projectIssuePackages.purpose` (free text, e.g. "Permit") | Label only |
| Visit created | `siteVisits.createdAt` | Not a planned date |

### What is missing and the proposal

**New table `projectMilestones`** (INC-012):

| Field | Meaning |
|---|---|
| `projectId`, `firmId` | Owner, same access rules as the rest of the project (INC-001 `requireProjectAccess`) |
| `kind` | `permit`, `tender`, `ifc`, `client_review`, `stage_end`, `other` |
| `title` | e.g. "Building permit submission" |
| `date` | Planned date, `YYYY-MM-DD` |
| `stageId` (optional) | Links the milestone to a stage, e.g. Tender belongs to Construction documents |
| `status` | `planned` or `done`. "Missed" is worked out on screen (planned and date is past), never stored |
| `doneDate` (optional) | When it actually happened |
| `issuePackageId` (optional) | The package that met it, e.g. the permit set from INC-010 |
| `createdBy`, `createdAt`, `updatedAt` | Audit |

**New table `projectMilestoneEvents`:** every date change keeps the old and new date and a short reason. Slipping a permit date is something a PM needs to see later, and it matches the append-only pattern already used for changes and deliverables.

**Site visits get one optional field, `plannedDate`.** The visit itself stays where it is; the timeline reads it directly so there is no duplicate milestone to keep in sync.

**Link to issue packages:** when someone logs a transmittal for a package whose stage has a planned Permit/Tender/IFC milestone, the Issues screen offers "Mark milestone done?" It never marks it by itself (same rule as everywhere else: a person confirms).

**Who can edit:** anyone with edit access to the project, which is the same rule as deliverables today. No new role.

## 5. Projects list changes

Today each card is: name, site, "Open equipment register", visit list, add-visit form. New version is a compact list, one row per project:

```
┌────────────────────────────────────────────────────────────────────────────┐
│ Projects                                               [ + New project ]   │
│ [ Search projects…      ]  Show: (Active) All                              │
├────────────────────────────────────────────────────────────────────────────┤
│ 357 King St Fit-out          Design development   Next: Permit · Dec 05 (28d)│
│ 357 King St · P-2041         4 changes to review · 2 overdue                │
├────────────────────────────────────────────────────────────────────────────┤
│ Harbour Clinic HVAC          Concept              Next: none set            │
│ 12 Wharf Rd                  All clear                                     │
└────────────────────────────────────────────────────────────────────────────┘
```

- The whole row opens the project home.
- "Next" is the nearest planned milestone, turning amber within 14 days and red when missed.
- Attention line: changes waiting for review and overdue deliverables, or "All clear".
- The big "Start an engineering project" form becomes a "+ New project" button that opens a small dialog (name, site, optional number and client, optional stage template).
- No site visit list, no "Add visit" box. Visits live in the project.
- This needs one new backend query, `projectSummary.list`, returning these few numbers per project so the list does not run six queries per row.

The top-level Home (`/`) dashboard is not changed in this plan. It can reuse the same summary query later.

## 6. Increment breakdown and order

Each increment follows the A.I.D.E. shape used for INC-001 to INC-010 (goal, plan, automated gate, human gate) and gets its own `INC-0xx.md` when it starts.

| ID | Name | What ships | Backend change | Depends on | Size |
|---|---|---|---|---|---|
| **INC-011** | Project home shell | `/projects/[id]` becomes Home; register moves to `/register` with redirect; project tab bar on every project screen; Site visits tab and page; small "Set up site visit" button and dialog; home cards 3, 4, 5, 7, 9 built from existing queries | None (read-only use of existing queries) | INC-005 to INC-010 | M |
| **INC-012** | Milestones and timeline bar | `projectMilestones` + events tables; add/edit/mark done; `siteVisits.plannedDate`; timeline bar; "Coming up" card; empty-state prompt; "mark milestone done?" offer on transmittal | Yes: 2 tables, 1 optional field, ~5 functions | INC-011 | M |
| **INC-013** | Projects list refocus | Compact rows, current stage, next milestone, attention line, "+ New project" dialog, search and active filter; visits removed from list | Yes: `projectSummary.list` query | INC-012 | S |
| **INC-014** | Project details and activity | Optional project number, client, status (active / on hold / closed); recent activity feed combining existing event tables | Yes: 3 optional fields on `projects`, one activity query | INC-011 | S to M |

**Why this order:** INC-011 fixes the main complaint (site-visit-first, no summary) with zero data risk because it only rearranges and reads. INC-012 is the one real new feature. INC-013 needs milestones to show "Next". INC-014 is polish and can slide.

**Tests per increment:** backend tests for each new function (access, validation, event history), one browser test per screen, full `npm run check` on the Mac. Synthetic data only; the INC-004 seed (`lookupSeed.seedSyntheticProject`) gets sample milestones and a planned visit so the home has something to show.

## 7. Risks and pushback

1. **INC-006 to INC-010 are not accepted yet** and nobody has tried those screens signed in. The home pulls numbers from all of them, so a bug there shows up on the home. Recommendation: do the INC-006 to INC-010 walkthrough as part of the INC-011 review. One sitting covers both.
2. **Do not let milestones grow into scheduling.** Dependencies, resource loading and Gantt bars are deliberately out. If you later want "Tender date moves when permit slips", that is a separate decision.
3. **Six cards is the maximum.** If the home starts gaining more, it becomes a dashboard nobody reads. Anything new should replace a card, not add one.

## 8. Open questions for Niko

1. **Milestone types.** Proposed: Permit, Tender, IFC, Client review, Stage end, Other. Anything missing, for example "Coordination meeting" or "Substantial completion"?
2. **Project details.** Is project number + client + status (active / on hold / closed) enough, or do you also want project type (fit-out, new build, retrofit) and building size?
3. **Timeline range.** Proposed: whole project from first to last milestone. Alternative: a rolling window of 3 months back and 6 months ahead. Whole project is simpler and I recommend it until a project has more than about 15 milestones.
4. **Who edits milestones.** Proposed: anyone with edit access to the project. Should it be only the project owner/admin instead?
5. **Start now?** I recommend starting INC-011 straight away since it has no data changes, and holding INC-012 until you answer questions 1 to 4.

## 9. Files that will change (for whoever builds it)

- `apps/web/src/app/projects/projects-workspace.tsx` (list)
- `apps/web/src/app/projects/[projectId]/page.tsx` (becomes home), new `project-home.tsx`, new `register/page.tsx` reusing `project-register.tsx`, new `visits/page.tsx`
- New shared `project-tabs.tsx` used by changes, delivery, impact, issues, import, equipment pages
- `convex/schema.ts`, new `convex/projectMilestones.ts`, new `convex/projectSummary.ts`, `convex/preparation.ts` (visit planned date, project details)
- `convex/lookupSeed.ts` (synthetic milestones)
- Tests under `tests/convex/` and `tests/e2e/`
