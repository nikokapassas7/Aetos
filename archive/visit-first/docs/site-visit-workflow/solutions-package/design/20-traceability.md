# 20. Design traceability

This matrix traces the accepted functional acceptance criteria to design elements and the planned verification approach. All entries remain `proposed` until the design package is formally reviewed. The named tests are planned verification coverage, not tests that already exist or have passed.

| source-id | implements-as | verified-by | Status | Notes |
|---|---|---|---|---|
| AC-SVW-001 | DES-8.1 firm creation; DES-7.1 firms/memberships | Planned Convex workspace authorization test | proposed | Cross-firm isolation. |
| AC-SVW-002 | DES-8.1 membership management; DES-7.1 memberships | Planned membership role tests | proposed | Access changes are firm-scoped. |
| AC-SVW-003 | DES-6.1 protected API; DES-8.1 auth gate | Planned signed-out query/mutation/file tests | proposed | No customer data before identity. |
| AC-SVW-004 | DES-5.1 access helpers; DES-8.1 tenant checks | Planned wrong-firm tests for read/write/list/export/file | proposed | Denial must not reveal record details. |
| AC-SVW-005 | DES-4.1 visit preparation; DES-7.1 siteVisits | Planned visit creation browser/function test | proposed | One lead owner. |
| AC-SVW-006 | DES-4.1 equipment intake; DES-6.1 import contract; DES-7.1 visitEquipment | Planned accepted-import test | proposed | Exact accepted file format remains open. |
| AC-SVW-007 | DES-6.1 import preview/commit; DES-10.1 validation | Planned invalid/partial-row browser test | proposed | No silent discard. |
| AC-SVW-008 | DES-11.1 work overview; DES-12.1 task clarity | Planned incomplete-preparation browser test | proposed | Show owner and outstanding work. |
| AC-SVW-009 | DES-7.1 evidenceItems; DES-10.1 association rules | Planned associated/unmatched evidence test | proposed | Field client is later milestone. |
| AC-SVW-010 | DES-10.1 device-saved/queued states; DES-15.1 device verification | Planned offline physical-device test | proposed | Later field-app implementation. |
| AC-SVW-011 | DES-6.1 evidence contract; DES-10.1 evidence lifecycle | Planned state-transition tests | proposed | Device and server states remain distinct. |
| AC-SVW-012 | DES-9.1 upload finalization; DES-14.1 transfer signals | Planned interrupted-upload test | proposed | No false upload success. |
| AC-SVW-013 | DES-5.1 domain model; DES-7.1 evidence/source refs | Planned provenance test | proposed | Preserve original evidence. |
| AC-SVW-014 | DES-10.1 unmatched evidence; DES-12.1 review UX | Planned unmatched/location-association test | proposed | No silent matching. |
| AC-SVW-015 | DES-4.1 review route; DES-11.1 evidence context | Planned evidence review browser test | proposed | Lead-only authorization. |
| AC-SVW-016 | DES-6.1 suggestions.list; DES-12.1 evidence-forward review | Planned source-opening browser test | proposed | Suggestion remains unconfirmed. |
| AC-SVW-017 | DES-5.1 decisions; DES-10.1 human approval rule | Planned accept/change/reject function test | proposed | No silent conclusion. |
| AC-SVW-018 | DES-7.1 engineerDecisions; DES-8.1 audit/provenance | Planned actor/source attribution test | proposed | Keep decision history. |
| AC-SVW-019 | DES-7.1 visitEquipment; DES-10.1 observation rules | Planned Not Observed/Missing distinction test | proposed | Missing needs human confirmation. |
| AC-SVW-020 | DES-7.1 deliverableRevisions; DES-11.1 report design | Planned schedule/report composition test | proposed | Link output to reviewed visit facts. |
| AC-SVW-021 | DES-10.1 deliverable state; DES-12.1 status presentation | Planned In Review/Published browser test | proposed | Review work is not official. |
| AC-SVW-022 | DES-6.1 publish; DES-10.1 publish guard | Planned incomplete/unapproved publish denial test | proposed | Lead approval required. |
| AC-SVW-023 | DES-7.1 deliverablePackages; DES-11.1 official output | Planned published package lookup test | proposed | Paired publication recommendation awaits owner approval. |
| AC-SVW-024 | DES-7.1 measurementEvents; DES-14.1 KPI events | Planned visit-end/completion event test | proposed | Numeric baseline/target set during pilot. |
| AC-SVW-025 | DES-7.1 measurementEvents; DES-11.1 follow-up capture | Planned evidence-follow-up recording test | proposed | Define reason taxonomy during pilot planning. |
| AC-SVW-026 | DES-7.1 decisions/measurementEvents; DES-14.1 pilot metrics | Planned suggestion and confidence event tests | proposed | Confidence method remains open. |
| AC-SVW-027 | DES-6.1 upload finalization; DES-14.1 server-confirmed measurement | Planned upload retry/loss event test | proposed | Loss remains user-reported and may miss silent loss. |
| BR-SVW-001–004 | DES-5.1 access helpers; DES-8.1 authorization model | Planned signed-out, wrong-firm, role, and assignment tests | proposed | Membership and one-lead rules. |
| BR-SVW-005–008 | DES-6.1 evidence API; DES-10.1 evidence transitions | Planned upload failure, provenance, and association tests | proposed | Truthful state and explicit matching. |
| BR-SVW-009–010 | DES-5.1 decisions; DES-10.1 engineer control | Planned suggestion-decision and Not Observed tests | proposed | AI never silently decides. |
| BR-SVW-011–014 | DES-7.1 deliverablePackages; DES-10.1 publication rules | Planned incomplete/stale/atomic publication and correction tests | proposed | Paired publication is recommended and awaits owner confirmation. |
| NFR-SEC-01–03 | DES-5.1 shared backend; DES-8.1 firm-level checks | Planned authorization tests for every protected operation | proposed | Hard gate before real customer data. |
| NFR-UX-01; NFR-REL-01 | DES-10.1 evidence states; DES-12.1 status UX | Planned offline/pending/uploaded UI and transfer-failure tests | proposed | No false upload-success display. |
| NFR-REL-02–03 | DES-7.1 measurementEvents; DES-14.1 transfer telemetry | Planned retry denominator and reported-loss tests | proposed | Loss measure cannot guarantee detection of silent loss. |
| NFR-COMP-01 | DES-8.1 data security; DES-13.1 deployment gates | Planned pre-pilot privacy/lifecycle checklist | proposed | No live data until obligations and provider controls are resolved. |
| NFR-AVAIL-01; NFR-OPS-01 | DES-13.1 deployment; DES-14.1 operations | Planned recovery/alert escalation exercise | proposed | No production environment or on-call currently exists. |
| NFR-PERF-01/02; NFR-A11Y-01; NFR-UX-02 | DES-16.1 technical NFRs; DES-12.1 UX | Planned pilot workflow measurement and selected browser/device accessibility checks | proposed | Targets/matrix must be chosen before pilot; no numbers invented. |
| Data Requirements §§8.1–8.5 | DES-7.1 logical schema; DES-5.1 domain model | Planned schema/relationship review and historical-snapshot tests | proposed | Exact fields, retention, and classification remain open. |

## Coverage gaps and deferred behavior

- The design covers all 27 acceptance criteria at the architecture/contract level; this is not implementation or test evidence.
- AC-SVW-009–014 and device portions of AC-SVW-027 require the later field-client/platform decision and remain deferred from the first web implementation.
- Authentication provider, file-storage provider/download method, import/export formats, publication approval behavior, data lifecycle, and numeric pilot targets remain open design decisions or gates.
- No feature-specific test IDs or implementation files exist yet; implementation planning should assign them and link test reports when they exist.
