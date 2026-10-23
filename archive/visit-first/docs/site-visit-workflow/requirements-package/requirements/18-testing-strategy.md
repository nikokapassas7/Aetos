# Testing strategy

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

## Test approach

Testing must show that the lead engineer can complete the workflow and that customer data and evidence remain correctly isolated and recoverable. The repository's `npm run check` is the baseline web check, but it does not prove Convex authorization, mobile capture, offline recovery, or end-to-end business behavior. Add focused tests as each real workflow capability is implemented; do not treat the current scaffold check as evidence this feature works.

| Test level | Focus | Example evidence |
|---|---|---|
| Unit | Validation, state transitions, import parsing, evidence lifecycle, suggestion decisions | Invalid transitions rejected; Not Observed retained distinctly; retry identity stable. |
| Convex/backend integration | Authentication, firm boundaries, data integrity, storage authorization | Unauthenticated and wrong-firm requests cannot read or change data; two-firm isolation tests pass. |
| Web browser workflow | Visit preparation, loading/empty/error states, review, draft and publication states | Exercise successful path plus import error, failed upload, processing failure, and unauthorized session. |
| Field/mobile workflow (later milestone) | Offline save, app restart, retry, upload acknowledgment, association | Pending evidence survives supported interruption and is not reported uploaded prematurely. |
| Export/deliverable | Schedule/report consistency and published version | Published deliverable contains reviewed information and keeps provenance. |

## Test environment and data

Use isolated synthetic firm workspaces, users, visits, equipment, and non-sensitive sample evidence. Never use customer photos or reports in ordinary test fixtures. Integration tests should provision at least two firms and test cross-firm denial. Storage-provider tests may use a controlled test bucket or stub until a vendor is chosen. Mobile offline tests require actual supported devices/platforms once those choices are made.

## Release verification

Run the project check, focused backend tests, and browser verification against the implemented workflow. Verify error paths and permissions, not just the happy path. Report anything blocked by missing credentials, deployment, storage provider, or device availability. Pilot KPIs are measured separately from engineering tests.
