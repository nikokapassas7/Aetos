---
format: aide-adversarial-findings@1
stage: design
worst_severity: medium
triage_counts:
  must-fix: 0
  should-fix: 3
  accepted: 3
---
# Design edge-case findings

| ID | Severity | Edge case | Required plan/design treatment |
|---|---|---|---|
| DEDGE-01 | Medium | Existing visit equipment may map to several similarly tagged project assets. | Explicit match decisions, preserve visit lineage, no tag-only merge. |
| DEDGE-02 | Medium | A source is newer but not authoritative, unavailable, or conflicts with another source. | Show source revision/freshness separately; route for review. |
| DEDGE-03 | Medium | Two reviewers approve different proposals against the same previous revision. | Expected-revision check and conflict resolution; no silent last-writer-wins. |
| DEDGE-04 | Low | A previously accepted deliverable is edited or project member removed. | Preserve accepted revision and revoke future access; define in later increments. |

No critical/high finding blocks planning.
