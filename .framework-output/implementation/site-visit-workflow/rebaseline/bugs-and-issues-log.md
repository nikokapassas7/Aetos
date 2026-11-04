# Issues log — MEP project workspace rebaseline

**Package:** 0.2.0-impl.1  
**Initial state:** INC-001 preflight found one pre-existing visit-publication response validation defect.

| ID | Reported | Increment | Type | Description | Severity | Status | Resolution |
|---|---|---|---|---|---|---|---|
### BUG-001 — Published visit package response fails validation

```yaml
id: BUG-001
title: Published visit package response fails validation
date-found: 2026-10-20
found-by: Codex during INC-001 preflight
severity: high
increment-id: INC-001
status: fixed
impact-type: defect
affected-components: []
requirements-impacted: []
design-impacted: []
```

**Repro:** Run `npm run test:convex`. The test “paired publication requires lead approval of the current reviewed draft” fails when it queries the published package through `deliverables.getCurrent`.

**Impact:** Published package reads fail Convex return validation, preventing the existing visit workflow from reliably reopening its published result.

**Suspected root cause:** `getCurrent` strips the package's `_id`, `_creationTime`, firm, visit, and creation idempotency fields, but returns the stored `publishIdempotencyKey`, which is not included in its public return validator.

**Scheduling note:** Fix this narrowly as a preflight blocker because the new project register must preserve the existing visit workflow; re-run the baseline suite before continuing INC-001.

**Resolution:** `deliverables.getCurrent` now omits the private publish idempotency key from its validated response. The deliverable regression test and the full Convex test suite pass (42 tests).

During execution, record defects and unresolved risks here with the affected increment. Never place secrets, customer names, photos, site notes, or other evidence in this log. Track product or architecture decisions in the change tracker instead.

### BUG-002 — Re-importing a visit list removes rows that project records may link to

```yaml
id: BUG-002
title: Re-importing a visit list removes rows that project records may link to
date-found: 2026-10-28
found-by: Claude during INC-003
severity: low
increment-id: INC-003
status: fixed
impact-type: risk
affected-components: []
requirements-impacted: [FR-P0-002]
design-impacted: []
```

**Repro:** Link a visit equipment row to a project record, then re-import that visit's CSV through visit preparation.

**Impact:** The existing visit import deletes and recreates the visit's equipment rows, so the link points at a row that no longer exists. The project record and link remain; the register shows "row no longer in the visit list". Pre-existing visit behaviour, left unchanged on purpose by INC-003.

**Scheduling note:** Decide in INC-009 (site reconciliation) whether visit re-import should be blocked once rows are linked, or links carried over by a deterministic key.

**Resolution (2026-11-04, INC-009):** `preparation.importEquipmentCsv` now refuses with `VISIT_ROWS_LINKED` once any visit row is linked to a project record; covered by `tests/convex/site-reconciliation.test.ts`.
