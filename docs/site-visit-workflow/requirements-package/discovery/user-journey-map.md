# Current user journey and evidence boundary

| Stage | User activity | Friction/evidence | Confidence |
|---|---|---|---|
| Design lookup | Engineer needs an equipment selection's current values while designing and searches schedules/spec sheets | A CRA selection reportedly changed many times, making the engineer search through successive spec sheets for the current unit and values | Direct user example; frequency across team unknown |
| Site evaluation preparation | Engineer compares available equipment list/drawings with planned work | Lists and drawings may be old; project preparation is not described in enough detail to define a standard method | Reported on two evaluation efforts; typicality unknown |
| Site observation | Engineer photographs nameplates/equipment and room drawings | Photos, nameplates, and lists later need to be consolidated; posted drawings may be photographed because a current digital drawing is unavailable | Directly reported for Kintrel and Rogers work |
| Post-visit reconciliation | Engineer compares observed conditions with source records, remakes or corrects equipment lists/drawings | Rework and reconstruction from photos; exact hours, review path, and deliverable acceptance are unknown | Directly reported, not quantified |
| Project task coordination | Project manager assigns work to junior engineers and coordinates review | User sees no obvious MEP-native standard analogous to Jira, but does not remember the detailed workflow | Product hypothesis only; needs an industry walkthrough |

## Proposed journey to validate

A design engineer opens the active project companion on a second monitor, navigates to a room/system, sees current selected equipment and values with source revision and approval status, then opens source details or change history. If the value is superseded or disputed, the engineer sees the decision and any review/deliverable work. A project manager sees stage and deliverable readiness, assigns work by discipline and output, and reviews completion against defined checks. A site visit may later submit evidence that creates a discrepancy for human reconciliation.

## Journey design principles

- Prioritize look-up speed and confidence in the current answer.
- Let users keep Revit/CAD, email, document management, and firm accounting tools in place initially.
- Put source/revision and approval state beside values, not behind a separate audit screen only.
- Treat site visits as one data input, not as the whole project lifecycle.
- Keep engineering work anchored to discipline, stage, system, room, and deliverable; do not make a Kanban board the primary mental model.
