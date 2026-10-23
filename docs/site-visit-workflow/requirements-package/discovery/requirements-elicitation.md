# Requirements elicitation — captured answers and open questions

## Captured from the product owner

- Reframe the product as a broader tool for MEP engineering firms, with project delivery coordination as the core.
- Lead with a live equipment and specification workspace that helps an engineer quickly find current selected equipment and key values by room/system while designing.
- Keep values linked to source documents, revisions, and change history; make the current answer easy to keep visible on a second monitor.
- Add a visual way to understand equipment across rooms/systems, ideally connected to drawings, but do not make drawing visualization a prerequisite to first value.
- Add design-project work assignment and review for project managers/junior engineers in an engineering-native format; do not copy Jira's Kanban model.
- Preserve site visit/recon reconciliation as a supporting workflow, especially where old lists/drawings need to be reconciled with photos and nameplates.
- Consider project-specific permit/tender package issuing and transmittal logs later; not initial scope.
- Prefer broad MEP applicability over a data-center-only product, while allowing the first pilot and templates to focus on a convenient project type if needed.
- Product owner is solo; build a coherent slice without relying on a staffed implementation team.
- Do not ask the Quasar contact to define the idea before presenting a concrete concept; no contact has been made as part of this work.

## Unresolved product questions (recorded as assumptions for first planning draft)

1. **Primary buyer:** firm principal, technical director, operations lead, or project manager? Unknown.
2. **Beachhead firm:** small/mid-size MEP consultancy vs. large multi-discipline organization? Unknown. Start with a small/mid-size firm as an adoption hypothesis, not a fact.
3. **System of record:** Would engineers curate a companion register, or must values sync from Revit/Autodesk Construction Cloud/document control to be trusted? Unknown and a major product risk.
4. **Authoritative selection:** Who can propose, approve, and supersede equipment selections? Unknown. MVP should support named reviewer and explicit approval state.
5. **Deliverable taxonomy:** Which stages/checklists are repeatable enough to template across firms? Unknown; make templates configurable and avoid a universal fixed stage set.
6. **Task/work model:** Does work need dates, dependencies, review gates, hours, or only owner/status? Unknown. MVP starts with accountable assignments attached to deliverables and design context; defer time/budget features.
7. **Drawings:** Are PDFs sufficient initially, or must the product understand Revit models/schedules? Unknown. Start with document/source links and human-managed room/system associations; prove value before BIM integration.
8. **Data trust/security:** Which project data can be hosted in a third-party SaaS and what retention, residency, access, and audit controls do target firms require? Unknown; cannot pilot real project data until resolved.
9. **User value measure:** What is acceptable retrieval time, reduction in stale-value use, and adoption frequency? Baselines unknown; instrument a pilot before setting numeric targets.
10. **Competitive process:** Which installed tools are non-negotiable at a target firm, and what would Aetos replace vs. complement? Unknown; benchmark is only a public product scan.

## Elicitation strategy

This is a solo founder planning artifact; no external interviews have been conducted. Convert the first complete concept into a low-burden validation package later: one screen mock, one concrete CRA equipment-change example, and a 20-minute walkthrough request. The first discovery conversation should ask for a recent project workflow and artifact examples, not ask the contact to invent requirements.
