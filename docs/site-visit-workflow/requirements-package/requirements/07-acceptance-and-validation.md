# Acceptance and validation plan

## P0 product acceptance

The first complete product slice is acceptable for a synthetic/redacted-data pilot when all of the following hold:

1. An authorized user can create a project-owned equipment record or import a representative schedule without a site visit being required.
2. Raw import provenance remains inspectable; duplicates/ambiguous rows require an explicit user choice.
3. An engineer can associate a key value with a source, revision/date, unit, and source location when known.
4. An engineer can find current equipment/value by project, room/system, tag/type, and see its current/pending/superseded/unverified state at a glance.
5. The engineer can open the source and see prior decisions/values without losing the current answer.
6. A selection change remains a proposal until an authorized human reviewer approves it; prior current value is preserved as superseded.
7. A changed record can show linked potential impacts, and an owner can explicitly mark an affected deliverable updated/not affected/needs clarification.
8. A firm/project access test confirms unauthorized users cannot read project records or protected source files.
9. Import, source-open, or save failures are visible and recoverable; the UI never says upload succeeded when it did not.
10. Engineer workflow can be completed in the web product with project context; no fake/mock data path is presented as a completed real workflow.

## Design-stage acceptance (P2 gate)

Do not build the full design-coordination layer until P0 is validated. When developed, an authorized PM must be able to configure/instantiate stages, assign a deliverable owner/reviewer/date, link design context, receive a submitted revision, return/accept with comments, and see a project readiness summary that reflects required checks and unresolved impacts.

## Pilot validation protocol (recommended)

- Use synthetic or redacted data until customer data/security gates clear.
- Prepare 15–30 representative equipment records across at least two rooms/systems and several spec documents, including a superseded selection and one conflict.
- Ask an engineer to complete a fixed set of lookup tasks using their current workflow and the product prototype; record completion time, source identification, confidence, and errors.
- Ask the PM/reviewer to handle one proposed selection change and identify potentially affected outputs.
- Observe time to import/curate and compare with expected maintenance burden.
- Capture qualitative response: “Would you use this on an active project every week?” and “What would prevent adoption?”
- Do not generalize from a single contact; compare at least two project types or two firms before fixing universal templates.

## Go/no-go signals (initial qualitative)

**Proceed to P1/P2** if engineers reliably find the current value and trust its source/status, users can maintain records at acceptable effort, and change-history context is valued. **Revisit scope** if every participant requires live Revit synchronization before seeing value, if an existing suite already presents this exact information effectively, or if customer security/contract requirements are beyond solo-founder readiness. Numeric thresholds are to be set after first baseline, not invented now.
