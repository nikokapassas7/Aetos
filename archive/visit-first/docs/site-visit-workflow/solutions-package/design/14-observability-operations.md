# 14. Observability and operations

## 14.1 Logging

| Level | Use | Safe content |
|---|---|---|
| Error | Failed workflow operation needing investigation | Operation type, sanitized error code, correlation ID, environment; no note/photo content, tokens, passwords, storage URLs, or raw customer records. |
| Warning | Recoverable retry, conflict, storage delay, denied action | Sanitized operation and outcome; avoid exposing whether another firm's record exists. |
| Info | Material state changes needed for support/audit | Actor reference, firm/visit reference only if permitted, event type, timestamp, result/revision; obey retention policy. |
| Debug | Local/test diagnostics only | Synthetic data and sanitized details; disable or restrict in production. |

Never log passwords, access keys, session tokens, private evidence, or report contents. Use request/correlation identifiers and redact provider errors that may contain signed URLs.

## 14.2 Required signals

| Signal | Source | Threshold |
|---|---|---|
| Web availability and backend function error rate | Selected host and Convex operations | Define before pilot; no numeric threshold exists. |
| Protected-operation denials and unexpected auth failures | Convex auth/access functions | Alert on abnormal volume; threshold and owner TBD. |
| Upload attempts, confirmed finalizations, pending age, failures, retries, orphan cleanup | Evidence lifecycle events | Track attempt denominator and confirmed success consistently; alert threshold TBD. |
| Published revision events and stale-revision conflicts | Deliverable mutations | Audit event required; no sensitive content in telemetry. |
| KPI events | Minimal workflow timestamps, follow-up flag, accepted suggestion outcome, confidence response | Product team/pilot engineers set baseline and target; describe silent evidence-loss measurement limits. |

Do not choose polling intervals or alert percentages until pilot volume and provider telemetry are known (NFR-PERF-01, NFR-OPS-01).

## 14.3 Health and incident response

The current public health query only reports a fixed `ready` value and does not prove customer-data or evidence operations are healthy. Keep it clearly labeled as backend connectivity. For production, monitor web reachability, Convex availability, auth failures, and evidence transfer outcomes without exposing customer data. No on-call person exists; before external pilot assign an incident owner, support contact, escalation path, and data/security incident procedure. Test the alert and recovery process before inviting pilot customers.

**Trace:** KPI-SVW-01–06; NFR-REL-01–03; NFR-AVAIL-01; NFR-OPS-01; repository rule against secrets/customer evidence in logs.
