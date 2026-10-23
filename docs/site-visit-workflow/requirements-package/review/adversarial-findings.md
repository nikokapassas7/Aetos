---
format: aide-adversarial-findings@1
stage: requirements
worst_severity: medium
triage_counts:
  must-fix: 0
  should-fix: 2
  accepted: 2
---
# Adversarial findings

| ID | Severity | Finding | Disposition |
|---|---|---|---|
| ADV-01 | Medium | Differentiation may be too close to existing authoring schedules and PIM. | Validate with actual user task test; do not claim market gap as fact. |
| ADV-02 | Medium | Maintaining a second source of truth may increase rather than reduce work. | Validate curation/sync burden in P0 pilot. |
| ADV-03 | Low | “Current” could mislead when source was not recently checked. | Requirements distinguish verification/freshness from synchronization. |
| ADV-04 | Low | Scope could expand to a full AEC platform. | P0 and explicit deferrals constrain scope. |

No critical/high finding blocks design.
