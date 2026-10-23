# 10. Non-Functional Requirements

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

> **Part of:** [Aetos Flow — Site visit workflow enhancement spec](../../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)

The project has not established service-level targets for speed, uptime, scale, accessibility, or field-device support. This section records testable safeguards already required and identifies the targets that must be chosen before an external pilot. It does not invent numerical service promises.

## 10.1 Performance Requirements

| ID | Baseline | Target / measurement | Priority / status |
|---|---|---|---|
| NFR-PERF-01 — Workflow response time | No deployed environment or response-time baseline exists. | Target, measured workflow operations, percentile, and telemetry source must be agreed after a hosting environment is selected and before pilot readiness. Measure representative visit preparation, evidence review, and deliverable completion operations. | Should; open target |
| NFR-PERF-02 — Evidence transfer capacity | No evidence upload flow, storage service, or file limits exist. | Expected photo/note size and volume and transfer target must be defined from pilot devices and survey samples before implementation. | Must for field pilot; open target |

## 10.2 Scalability Requirements

No target exists for number of firms, members, visits, or evidence volume. Before pilot deployment, the product team and pilot engineers must define an expected usage envelope and verify that the selected service can support it. No growth percentage or concurrent-user count is assumed.

## 10.3 Security Requirements

| ID | Baseline | Required target | Verification | Priority |
|---|---|---|---|---|
| NFR-SEC-01 — Customer-data authorization | Customer sign-in and firm permission checks are not configured; current app contains sample data only. | **Zero** customer records or files are returned or changed for an unauthenticated user, a non-member, or a user without the required permission. | Exercise every protected query, mutation, action, and file-access path as signed-out, wrong-firm, and insufficient-permission users. | Must; hard gate before real customer data |
| NFR-SEC-02 — Firm isolation | No customer data model or isolation checks exist. | **Zero** cross-firm data access through any client or service operation. | Cross-firm authorization checks at the Convex boundary; verify both allowed and denied cases. | Must; hard gate before real customer data |
| NFR-SEC-03 — Shared authorization rules | Current app has no customer access rules. | All shared business and access rules are enforced in Convex; web and field clients do not rely on client-only checks. | Review server functions and test access through the generated typed API. | Must; repository architecture constraint |

Encryption standards, session duration, security event retention, key changes, formal threat model, and applicable compliance controls remain open for security design. No framework or vendor is selected here.

## 10.4 Usability and Accessibility Requirements

| ID | Baseline | Target / measurement | Priority / status |
|---|---|---|---|
| NFR-UX-01 — Evidence-state communication | No evidence UI exists. | For every defined evidence state and upload failure, the user can distinguish local save, queued, service-confirmed upload, processing, and review; no local save is labeled uploaded. Validate against state/failure scenarios. | Must; see FR3.1.3–FR3.1.4 |
| NFR-A11Y-01 — Accessibility and supported devices | No conformance target or supported-device matrix is set. | Product owner agrees standard, browsers, and field devices with pilot engineers before design is finalized; test against the chosen matrix before pilot. | Must for pilot; target open |
| NFR-UX-02 — Usability | No pilot usability baseline or target exists. | Validate the primary visit workflow with pilot engineers; set a measurable threshold during pilot planning if one is required. | Should; target open |

## 10.5 Reliability and Availability Requirements

| ID | Baseline | Target / measurement | Priority / status |
|---|---|---|---|
| NFR-REL-01 — Honest upload state | No upload workflow exists. | In all defined success/failure cases, an item is shown as uploaded only after server confirmation; pending or failed transfers remain distinguishable. | Must; verify normal, offline, interrupted, and failed transfer paths. |
| NFR-REL-02 — Evidence loss | No evidence capture/storage exists, so no loss baseline is measured. | Product team and pilot engineers will set the baseline and target during the pilot. Track saved photos/notes that are not recoverable from device or service. | Must to measure; numeric target open until pilot. |
| NFR-REL-03 — Upload success | No upload baseline or monitoring exists. | Product team will establish baseline and target during the pilot using service-confirmed successful uploads divided by upload attempts. | Must to measure; numeric target open until pilot. |
| NFR-AVAIL-01 — Service availability and recovery | App is local only; no production host, monitoring, backup, or recovery target is documented. | Hosting, availability target, recovery time objective, and recovery point objective must be decided and measured before external pilot. | Must for external pilot; open target |

Offline saving and later upload are product requirements. Exact behavior after app closure, device loss, repeated failure, backup, retry/resume, and duplicate transfer remains open and must be specified and verified before real field data is used.

## 10.6 Compliance and Data Lifecycle

| ID | Baseline | Required target / measurement | Priority / status |
|---|---|---|---|
| NFR-COMP-01 — Privacy and data lifecycle | Applicable laws, standards, data residency, and retention/deletion obligations are unknown. | Before real customer or pilot evidence is used, identify applicable obligations and define data classification, collection limits, retention/deletion, backup, and access review. Record the obligation source and verify required controls. | Must; hard gate before real data |

See the [constraint register](../analysis/constraint-register.md) and [assumption log](../analysis/assumption-log.md).

## 10.7 Observability and Operational Readiness

| ID | Baseline | Required target / measurement | Priority / status |
|---|---|---|---|
| NFR-OPS-01 — Pilot operations | No monitoring/alerting service, production host, or on-call person is configured. | Before external pilot, assign an operational owner, select hosting/monitoring, define alerts/escalation, and specify how upload failures and customer-data access issues are detected. Verify by exercising the alert/escalation procedure. | Must before external pilot; details open |

Numeric monitoring retention and service thresholds remain open.
