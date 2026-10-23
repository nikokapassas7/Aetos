# 16. Technical non-functional requirements

| Concern | Technical design target | Measurement/verification | Requirement |
|---|---|---|---|
| Customer authorization | Zero protected customer records/files returned or changed for unauthenticated, non-member, wrong-firm, or insufficient-permission callers. | Convex boundary tests for every protected query/mutation/action/file path. | NFR-SEC-01 |
| Firm isolation | Zero cross-firm access via web, field, export, file, or service path. | Paired firm A/B tests and record-link traversal cases. | NFR-SEC-02 |
| Shared enforcement | All shared permission/workflow rules in Convex. | Code review and tests; clients cannot bypass. | NFR-SEC-03 |
| Evidence status | Never show uploaded until service receipt and metadata finalization are confirmed; preserve pending/failed distinction. | Simulate offline, interruption, storage failure, and finalize failure. | NFR-UX-01; NFR-REL-01 |
| Evidence durability | Preserve recoverability through normal restarts and retry; define device-loss limitations and actual guarantee before field pilot. | Real-device tests, storage-pressure and permission failures; pilot KPI for reported loss with stated detection limits. | NFR-REL-02 |
| Upload success | Count server-confirmed successes against consistently defined upload attempts; retries are not silently omitted from denominator. | Server-recorded attempt/finalization events; reconcile incomplete attempts. | NFR-REL-03 |
| Privacy/lifecycle | Classify data and decide legal basis/obligations, minimization, retention/deletion, backup, and region before real data. | Document obligation source and verify provider controls before pilot. | NFR-COMP-01 |
| Availability/recovery | Hosting, availability target, recovery time/recovery point objectives remain unset. Set before external pilot, do not invent now. | Provider capability review and recovery exercise. | NFR-AVAIL-01 |
| Pilot operations | Assign owner, select monitoring, define alerts/escalation for outages, upload failures, and access incidents. | Exercise alert and incident procedure before pilot. | NFR-OPS-01 |
| Performance and capacity | No numeric response time or file size/volume target. Measure representative workflow and pilot media; choose limits/targets before implementation/pilot. | Baseline with chosen host, Convex plan, representative synthetic data/files. | NFR-PERF-01/02 |
| Scale | Firm/member/visit/concurrency envelope not known. | Establish pilot envelope and verify platform capacity before pilot. | NFR Scalability §10.2 |
| Accessibility/device support | Conformance standard, browsers, and field devices TBD. | Select target with pilot engineers; test web and physical device workflows. | NFR-A11Y-01 |
| Usability | No numeric usability target. | Walk through primary visit workflow with pilot engineers and set a pilot measure if useful. | NFR-UX-02 |

**No unsupported service promises:** do not claim a particular uptime, page speed, capacity, backup window, device matrix, or loss-prevention percentage until measured and approved.
