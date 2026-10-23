# 17. Risk assessment

| # | Risk | Likelihood | Impact | Mitigation / gate |
|---:|---|---|---|---|
| 1 | Customer data is exposed before auth/firm checks are correct. | High until implemented | Critical | Keep customer-data functions disabled; implement Convex auth and per-operation firm/visit guards; test signed-out, wrong-firm, insufficient-role cases before live data. |
| 2 | Evidence download URL can be shared or reused outside intended access. | Medium if bearer URLs are used | High | Avoid long-lived bearer URLs; test authorization at download time or choose expiring signed URL storage; assess file-size/serving limits. |
| 3 | Convex Auth maturity or Next.js integration mismatch delays secure sign-in. | Medium | High | Compare beta Convex Auth/client-only use with hosted OIDC provider before auth implementation; retain no-data gate until verified. |
| 4 | Offline photo/note is lost or shown as uploaded before durable server receipt. | Medium/high in weak connectivity | High | Design explicit durable queue, confirm each state, idempotent retries, device failure recovery; validate on real target devices before field pilot. |
| 5 | Equipment data import silently drops or misidentifies rows. | Medium | High | Use row-level preview, preserve source identifiers, require correction/confirmation, and test representative customer lists. |
| 6 | AI suggestion is mistaken for an engineering conclusion or loses source provenance. | Medium | High | Require explicit human decision; store source evidence and immutable decision history; label uncertainty. |
| 7 | Schedule and report publish inconsistently or a correction overwrites the official record. | Medium | High | Recommend atomic paired publication with expected revision and immutable history; obtain product-owner confirmation before build. |
| 8 | Privacy, retention, backup, or data residency does not meet customer obligations. | Unknown | Critical before pilot | Identify obligations and define lifecycle/provider controls before real evidence is stored. |
| 9 | No one receives or responds to an outage/security alert. | Certain today | High before external pilot | Assign operational owner and support/escalation path; exercise monitoring and incident runbook. |
| 10 | Pilot metrics misstate upload success or fail to detect silent evidence loss. | Medium | Medium/high | Define attempt/retry denominator; server-record successes; report loss as user-reported with known detection limits; set baseline with pilot engineers. |
