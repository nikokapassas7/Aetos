# INC-004 refinement — room/system lookup (draft for product-owner review)

**Status:** Implemented 2026-10-24 on these provisional assumptions (see [verification](verification-inc004-2026-10-24.md)). The questions at the end are still open for the product owner and can change the key-value table or default grouping without rework. Items marked **Assumption** need product-owner confirmation, ideally against one redacted schedule from the data-centre evaluation.

## Why this increment goes next

INC-001 and INC-002 created the record (project equipment with room/system context, plus source-linked approved values with history). INC-004 is the first point where anyone can use that record to answer a design question, so it is the first point where the product hypothesis can be tested. Proposed change: **remove the hard dependency on INC-003** and run INC-004 on manually entered or seeded synthetic data. INC-003 import then follows, shaped by what the lookup actually needs.

## The lookup questions it must answer

1. "Which unit are we using in room R, and per which document and revision?"
2. "What is the current value of field F (capacity, airflow, electrical) for tag T?"
3. "What equipment serves system S, and where is each piece?"
4. "Which records in this room or system are incomplete, unsourced, or waiting for review?"

**Target (Assumption):** a designer answers question 1 or 2 in under 30 seconds from opening the project, compared with the current search through spec sheets, schedules and email. The human gate times this against the prior file-search path.

## Grouping

- Default view: Building/area → Room → equipment rows. Toggle to System → equipment rows (with room shown per row).
- Records with no room or system appear under "Unassigned location" or "Unassigned system", never hidden.
- Discipline and status are filters, not grouping levels. **Assumption:** room hierarchy is two levels at most for the first release (PRD open question 13 is still unresolved).

## What each row shows

Tag, type, selected model, room, system, and **up to four key values** for that equipment type, each with its unit and a state badge. The source title and revision for the model value appear on hover or expand.

Key values per type (**Assumption**, to replace with the firm's own schedule columns):

| Type | Key values |
|---|---|
| CRAC/CRAH | Cooling capacity, airflow, electrical (V/ph/Hz), FLA or MCA |
| AHU / RTU | Supply airflow, cooling capacity, heating capacity, electrical |
| Chiller | Capacity, efficiency (kW/ton or EER), electrical, refrigerant |
| Pump | Flow, head, motor power, electrical |
| Fan | Airflow, static pressure, motor power, electrical |
| Other | First four fields that have an approved value, in field-name order |

Key-value choice per type should become a small firm-editable list later; for this increment a fixed default per type is enough.

## States the lookup must keep apart

| State | Meaning on screen |
|---|---|
| Current | An approved revision exists, and its source's latest check is available |
| Current, needs source check | Approved, but the latest source check is missing, inaccessible, unverified or superseded |
| Proposed | A draft exists and has not been approved. Shown beside the current value, never instead of it |
| No value | The field has no revision at all |
| No match | The search found nothing (distinct from "No value") |

## Search

One box matching tag, type, model, room, system, and the text of current approved values. Filters: discipline, building/area, room, system, state. Results are bounded and paginated, as INC-004 already requires.

## Compact lookup mode

A narrow layout (around 420 px wide) for a second monitor: search box, current project and room context pinned at the top, results as cards with current value, unit, state and source. Opening a card shows the full INC-002 detail.

## Changes to the existing INC-004 plan

1. Dependencies become INC-001 and INC-002 only; add a synthetic seed (about 40 records over 3 rooms and 4 systems, including duplicate tags, a missing source and a superseded value) for tests and the human gate.
2. Add the five states above to the Outcome and Success Criteria.
3. Record which key values show per type as a configuration constant, not hard-coded in the UI.
4. Consider adding `date` and `selection` value types alongside text/number/boolean if the key-value list needs them (open decision 2 in [product direction](../../../../docs/product-direction.md)).

## Questions for the product owner

1. Confirm or edit the key-value table above, ideally from a real redacted schedule.
2. Is Building/area → Room the right default, or do your designers think System first?
3. Is the 30-second target the right bar for the human gate?
4. OK to run INC-004 before INC-003 on seeded data?
