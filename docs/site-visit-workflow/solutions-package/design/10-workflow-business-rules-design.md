# 10. Workflow and business-rules design

## 10.1 End-to-end workflow

```mermaid
flowchart TD
  SignIn[Engineer signs in] --> Select[Open authorized firm/project]
  Select --> Prepare[Create visit and add equipment information]
  Prepare --> Validate{Preparation valid?}
  Validate -->|No| Fix[Show rows/fields to correct]
  Fix --> Prepare
  Validate -->|Yes| Field[Later field app captures evidence]
  Field --> Local[Save locally / queue while offline]
  Local --> Upload[Transfer when connected]
  Upload --> Confirm{Backend confirms receipt?}
  Confirm -->|No| Pending[Keep pending/failed; retry safely]
  Pending --> Upload
  Confirm -->|Yes| Review[Review evidence, association, and suggestions]
  Review --> Human[Engineer accepts, changes, or rejects suggestions]
  Human --> Complete[Complete schedule and report]
  Complete --> ReviewState[In Review]
  ReviewState --> Ready{Both deliverables ready and approved?}
  Ready -->|No| Complete
  Ready -->|Yes| Publish[Publish one paired visit package]
```

The first web implementation can build preparation and review/deliverable stages against clearly labeled sample data, then connect them after auth and data guards are ready. Field capture and offline storage are later work.

## 10.2 Required state distinctions

### Evidence transfer/review

| State | Meaning | Allowed next state |
|---|---|---|
| Device-saved | Future field client confirms bytes and metadata are safely persisted on device | Queued, or local-save failure shown to user |
| Queued | Evidence awaits transfer; no service receipt exists | Uploading, cancelled only through explicit user action if safe |
| Uploading | Transfer is in progress | Server-uploaded after backend confirmation, or retryable failure |
| Server-uploaded | Backend has finalized the evidence record and confirmed storage receipt | Processed (if applicable), reviewed |
| Processed | Optional processing completed; result remains a suggestion | Reviewed |
| Reviewed | Engineer reviewed/associated the evidence or explicitly left it unresolved | Remains with decision history |
| Failed/pending | Transfer or finalization is incomplete | Retry/resume; never represent as uploaded |

Not all device states live in Convex: before upload, the field client owns the local record. The exact local and server state enums must map to the same user-visible meanings.

### Visit and deliverables

The visit's detailed lifecycle status list remains open. Use stage-oriented labels derived from task completion until the product owner approves persistent visit states. Deliverables have at least a draft/work state, **In Review**, and **Published**. Publication requires explicit lead-engineer approval and a current expected revision.

**Recommended publication rule:** publish the schedule and report together as one versioned visit package after both are complete and approved. This avoids an official schedule that does not match its report and prevents partial publication. The action must atomically set the package's official revision; if the two records cannot be committed together, neither becomes published. A correction creates a new package revision and preserves the prior published version. This recommendation resolves the edge case of partial publication but remains a proposed product decision for owner review.

## 10.3 Business rule implementation

| Rule | Enforcement location | Behavior |
|---|---|---|
| BR-SVW-001–004: firm access and one lead | Convex membership/visit functions | Verify identity, firm, role, and assigned lead on each operation. |
| BR-SVW-005–008: honest evidence state and source | Evidence mutations + client state display | Only finalize after storage confirmation; uncertain match stays unmatched/location-linked; preserve original source. |
| BR-SVW-009–010: human decision; Not Observed differs from Missing | Suggestion decision mutation + typed observation enum | Do not change equipment values until an engineer acts; only human action confirms missing. |
| BR-SVW-011–014: review and publication | Deliverable revision/publish mutation | Require both required items, approval, expected revision, and atomic package publication; preserve history. |
| Import validation | Preview/commit operation | Show all invalid rows/fields; commit only valid/explicitly resolved rows; no silent discard. |
| Retry/idempotency | Upload finalization and other retried mutations | Stable logical operation ID prevents duplicate evidence; conflicts are surfaced rather than overwritten. |

## 10.4 Concurrency and failure behavior

- Form validation errors preserve entered information and identify what needs correction.
- If membership or assignment changes while a page is open, the backend denies the next operation and the client stops protected subscriptions.
- If two tabs edit a deliverable, compare the submitted expected revision with the current revision; return a conflict and let the engineer reload/reconcile.
- If evidence bytes transfer but metadata finalization fails, keep the client item pending and retry finalization with the same operation ID; later cleanup removes an orphan if recovery cannot complete.
- Storage failure, local storage full, camera permission denied, app closure, sign-out with unsynced evidence, and device loss need explicit recovery behavior before field-app implementation.

**Trace:** FR2–FR5; BR-SVW-001–014; NFR-UX-01; NFR-REL-01–03; readiness conditions 3–5; accepted edge-case review findings.
