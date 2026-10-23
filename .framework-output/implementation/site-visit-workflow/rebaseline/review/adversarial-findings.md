# Adversarial review findings — implementation rebaseline

| Severity | Finding | Treatment |
|---|---|---|
| Important | Broad MEP scope could hide different workflows and undermine a supposedly universal stage model. | Templates and assignments are configurable; start with a small representative MEP workflow, measure changes, avoid hard-coded universal stages. |
| Important | A “current” value can be wrong if its source is old or conflicting. | INC-002 records source/revision/status and requires explicit freshness/conflict treatment; no silent winner. |
| Important | Automatically inferred deliverable impact can overstate certainty. | INC-006 flags potential impact only; a human records disposition and reason. |
| Important | A project-side overlay may duplicate Revit schedule data and create more admin. | INC-003/004 include import and usability gates; scope remains complement-first with no Revit writeback. |
| Minor | Commercial demand and buying authority have not been validated. | Marked as an explicit market hypothesis; technical build does not establish willingness to pay. |
| Minor | Full transmittal requirements differ by client/contract. | INC-010 is later, manual, and records a revision-locked issue history only. |
