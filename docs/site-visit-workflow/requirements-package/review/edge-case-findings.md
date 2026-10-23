---
format: aide-adversarial-findings@1
stage: requirements
worst_severity: medium
triage_counts:
  must-fix: 0
  should-fix: 3
  accepted: 3
---
# Edge-case findings

| ID | Severity | Edge case | Design action |
|---|---|---|---|
| EDGE-01 | Medium | Same tag reused across buildings or equipment classes | Identity must include stable project ID; tag alone cannot deduplicate. |
| EDGE-02 | Medium | Different units or competing source revisions | Specify typed values, units, source precedence, and conflict review before coding. |
| EDGE-03 | Medium | Concurrent approvals or source inaccessible after record acceptance | Use optimistic concurrency/audit; show unavailable source while retaining captured lineage metadata. |
| EDGE-04 | Low | Partial import, withdrawn proposal, removed project member, accepted deliverable later revised | Add explicit state transitions and access revocation behavior in design. |

No critical/high finding blocks design.
