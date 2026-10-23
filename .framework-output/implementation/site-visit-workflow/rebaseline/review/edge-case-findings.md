# Edge-case review findings — implementation rebaseline

| Area | Edge case | Planned handling |
|---|---|---|
| Authorization | Inactive member, wrong firm, cross-project ID, engineer reviewing own/unauthorized change | Convex parent checks and negative authorization tests in every affected domain. |
| Equipment identity | Same tag in separate rooms; missing tag; room/system rename | Stable project IDs and contextual location; tags are not global identities. |
| Source record | Stale drawing, conflicting spec, superseded selection, inaccessible source | Preserve provenance and revision; expose freshness/conflict; require explicit review. |
| Change review | Two edits based on same revision; reviewer access revoked; rejection or withdrawal | Expected-revision checks, append-only decisions, and explicit state transitions. |
| Import | Repeat import, ambiguous match, malformed rows, new columns, partial retry | Preview, explicit resolution, idempotency key, raw source retention, bounded limits. |
| Impact mapping | Deliverable renamed, archived, later revised, or only potentially affected | Stable IDs/revisions; potential impact separated from human disposition. |
| Stage templates | Template changes after project starts; cross-discipline assignments | Versioned templates and project-level assignment snapshots. |
| Field evidence | Not observed vs missing, upload interruption, duplicate association | Preserve distinct states and server-confirmed upload/review lifecycle; reuse current recovery patterns. |
| Package issue | Draft included, recipient changed, reissue, delivery proof absent | Only approved locked revisions; immutable event per issue/reissue; missing receipt remains visible. |
| Historical records | Project linkage alters old visit report | Do not rewrite prior snapshots; validate regression behavior. |
