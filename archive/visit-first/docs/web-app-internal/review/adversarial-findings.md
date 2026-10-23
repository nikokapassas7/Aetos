---
schema: aide-adversarial-findings@1
target_artifact: reverse-engineering-doc
target_path: docs/web-app-internal/
target_commit: 3d99ad6
produced_by: review-adversarial
produced_at: 2026-10-09T14:20:57Z
stage: reverse-engineering
severity_counts: { critical: 0, high: 0, medium: 1, low: 0 }
triage_counts: { must-fix: 0, should-fix: 0, consider: 1, wont-fix: 0 }
worst_severity: medium
finding_ids: [ADV-001]
---

# Adversarial findings — RE Part A — aetos-flow

## Triage summary

| ID | Severity | Category | Finding (one line) | Action |
|---|---|---|---|---|
| ADV-001 | medium | Hidden assumption | The dirty tree is disclosed, but the base commit SHA does not reproduce the exact source snapshot. | consider |

## All findings

### ADV-001 · medium · Hidden assumption
- **Evidence:** `01-application-overview.md` frontmatter, lines 2–4.
- **Risk:** `last_verified_against_commit` points to HEAD while the docs also reflect uncommitted changes. A downstream KB build from a clean checkout of that SHA may ingest statements that cannot be reproduced from its source commit.
- **Recommendation:** Before KB ingestion, either create a clean source commit and refresh the metadata, or preserve a versioned patch/source-tree digest alongside the commit so the extracted state is reproducible.
