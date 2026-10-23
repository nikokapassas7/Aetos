# Design change tracker — Site visit workflow

| Field | Value |
|---|---|
| Artifact | Aetos Flow — Site visit workflow design package |
| Artifact type | Brownfield design package, separate from the combined requirements enhancement spec |
| Feature | `site-visit-workflow` |
| Current design version | 0.1.0-design.1 |
| Requirements version consumed | 0.1.0-req.1 |
| Source repository version | 0.1.0 (`apps/web/package.json`); working-tree sources were checked at HEAD `3d99ad6e76013ef73cf08190e82f4b551e4802f1` |
| Architecture baseline | `docs/site-visit-workflow/solutions-package/discovery/architecture-baseline.md` |
| Status | Formal design review complete; CONDITIONAL GO accepted 2026-10-15 |

## Scope and completeness

See [scoping result](scoping-result.md). All design blocks listed there are in scope. `affects-repos` is N/A because this feature targets the single selected source repo. Separate ADR files are not planned until a significant technology/vendor decision is actually selected; design decisions remain traceable in the package. No block is skipped.

| Block | Status |
|---|---|
| Executive summary / solution overview | Complete |
| Technology stack | Complete |
| Solution architecture | Complete |
| Frontend design | Complete |
| Backend design | Complete |
| API design | Complete |
| Database design | Complete |
| Security design | Complete |
| Integration design | Complete |
| Workflow/business-rules design | Complete |
| Dashboard/reporting design | Complete |
| UX design | Complete |
| Deployment/DevOps | Complete |
| Observability/operations | Complete |
| Testing strategy | Complete |
| Technical NFRs | Complete |
| Risk assessment | Complete |
| Glossary, traceability, change log | Complete |

## Tracked design changes

| # | Date | Change type | Parts affected | Section / file | Decision or design change | Source / trace | Status |
|---|---|---|---|---|---|---|---|
| 1 | 2026-10-15 | Added | docs, ui, api, auth, data | `01-solution-overview.md` | DES-1.1 — Design the web workflow with Convex as shared source of truth; keep the field app as a later client. | FR1–FR5; BR-SVW-001–014; architecture baseline | Proposed |
| 2 | 2026-10-15 | Added | docs, config, build | `02-technology-stack.md` | DES-2.1 — Pin the existing application stack and recommend Node.js 24.22.0 to honor the repository's Node 24 requirement; mark the currently unpinned npm version and open service choices. | `package-lock.json`, `.nvmrc`, NFR-PERF-01/02 | Proposed |
| 3 | 2026-10-15 | Added | docs, api, auth, data, infra | `03-solution-architecture.md` | DES-3.1 — Use Next.js as the first client and Convex as shared authority; retain the future field-client boundary; evaluate Convex file storage as the preferred initial candidate. | FR1–FR5; BR-SVW-001–014; PRD §2.4; architecture baseline | Proposed |
| 4 | 2026-10-15 | Added | docs, ui, auth | `04-frontend-design.md` | DES-4.1 — Define web route responsibilities, typed Convex state, and fail-closed access presentation without treating UI guards as security. | FR1–FR5; NFR-SEC-01–03; NFR-A11Y-01; baseline | Proposed |
| 5 | 2026-10-15 | Added | docs, api, auth, data | `05-backend-design.md` | DES-5.1 — Group shared rules in Convex and separate persistent equipment identities from visit observations; use immutable deliverable revisions. | FR1–FR5; BR-SVW-001–014; Data Requirements §§8.1–8.5; readiness conditions 4–5 | Proposed |
| 6 | 2026-10-15 | Added | docs, api, auth, data | `06-api-design.md` | DES-6.1 — Define typed Convex operation contracts, server authorization, retry/error behavior, and secure evidence transfer without introducing REST. | FR1–FR6; NFR-SEC-01–03; NFR-REL-01–03; Convex official docs | Proposed |
| 7 | 2026-10-15 | Added | docs, data | `07-database-design.md` | DES-7.1 — Model firm/project/visit/evidence/review/output records with persistent equipment identities and visit-specific snapshots. | Data Requirements §§8.1–8.5; BR-SVW-010–014; readiness condition 5 | Proposed |
| 8 | 2026-10-15 | Added | docs, auth, api, data | `08-security-design.md` | DES-8.1 — Gate real customer data on identity and Convex authorization; specify least-privilege access and evidence security controls. | NFR-SEC-01–03; NFR-COMP-01; readiness conditions 2, 6 | Proposed |
| 9 | 2026-10-15 | Added | docs, ui, data, api | `10-workflow-business-rules-design.md` | DES-10.1 — Recommend atomic paired publication of schedule and report; preserve prior published revisions and explicit evidence lifecycle states. | FR3–FR5; BR-SVW-005–014; edge-case finding; readiness conditions 3–5 | Proposed; owner confirmation before build |
| 10 | 2026-10-15 | Added | docs, ui, data | `11-dashboard-reporting-design.md` | DES-11.1 — Orient the engineer around next actions and truthful evidence/review/publication states; keep administrator view separate from survey data. | FR1–FR6; requirements Views/Dashboards; NFR-UX-01 | Proposed |
| 11 | 2026-10-15 | Added | docs, infra, config | `13-deployment-devops.md` | DES-13.1 — Keep local-only baseline, add isolated preview/test before pilot, and require controlled release/recovery planning; hosting remains open. | Architecture baseline; NFR-AVAIL-01; NFR-OPS-01 | Proposed |
| 12 | 2026-10-15 | Added | docs, infra, data | `14-observability-operations.md` | DES-14.1 — Measure transfer and authorization outcomes without logging secrets/customer evidence; assign operations before external pilot. | KPI-SVW-01–06; NFR-REL-01–03; NFR-OPS-01 | Proposed |
| 13 | 2026-10-15 | Added | docs, build, api, auth | `15-testing-strategy.md` | DES-15.1 — Verify firm isolation, evidence lifecycle, publication integrity, and supported browser/device behavior. | AC-SVW-001–027; NFR-SEC-01–03; NFR-REL-01–03 | Proposed |
| 14 | 2026-10-15 | Added | docs, auth, data, infra | `17-risk-assessment.md` | DES-17.1 — Gate real data/pilot on identity, privacy, offline recovery, secure file access, publication integrity, and assigned operations. | Readiness conditions 1–8; requirements risk register | Proposed |
| 15 | 2026-10-15 | Added | docs, auth, api, infra | `09-integration-design.md` | DES-9.1 — Evaluate Convex Auth maturity and secure storage/download behavior before selecting providers. | PRD §2.4; build guide; NFR-SEC-01–03; Convex official docs | Proposed |
| 16 | 2026-10-15 | Added | docs, ui, auth | `12-ux-design.md` | DES-12.1 — Follow the approved brand direction, make states understandable without color, and keep the web field-capture boundary clear. | NFR-UX-01/02; NFR-A11Y-01; brand foundation | Proposed |
| 17 | 2026-10-15 | Added | docs, infra, config | `16-nfrs-technical.md` | DES-16.1 — Preserve security and evidence safeguards while leaving numeric service targets for pilot measurement. | NFR-PERF-01/02; NFR-AVAIL-01; NFR-OPS-01; NFR-COMP-01; NFR-A11Y-01 | Proposed |
| 18 | 2026-10-15 | Added | docs, config, data, auth, infra | `.framework-output/design/site-visit-workflow/verification-report-2026-10-15.md` | Source verification — PASS WITH OBSERVATIONS; checked package completeness, source accuracy, cross-section consistency, and change tracking. | Working-tree source checked on 2026-10-15 (HEAD `3d99ad6e76013ef73cf08190e82f4b551e4802f1`); requirements `0.1.0-req.1`; official Node/Convex docs | Verified with 4 observations |

## Detailed change — #18

| Field | Value |
|---|---|
| Date | 2026-10-15 |
| Change type | Addition |
| Parts affected | docs, config, data, auth, infra |
| Section / file | `.framework-output/design/site-visit-workflow/verification-report-2026-10-15.md` |
| Source version | Requirements `0.1.0-req.1`; repository package `0.1.0`; working-tree source checked at HEAD `3d99ad6e76013ef73cf08190e82f4b551e4802f1` plus uncommitted workspace files. |

**Description:** Completed the source-verification pass for the assembled design; checked required artifacts, representative claims, cross-section consistency, and change tracking. Recorded four open-decision observations.

**Before:** The design package had not yet been checked as a complete assembled artifact against its cited sources.

**After:** Source verification is PASS WITH OBSERVATIONS; no source-accuracy failures were found in the five spot checks.

**Verification:** Read the working-tree app/backend/manifests, relevant PRD and requirements sections, official Node release information, and official Convex Auth/File Storage documentation. Full report: `.framework-output/design/site-visit-workflow/verification-report-2026-10-15.md`.

**Cross-impact:** No requirements change. The Auth, file-storage/download, paired-publication, and pilot-operations observations remain visible in design/security/integration/workflow/NFR sections and need review before their implementation gates.

## Formal review record — 2026-10-16

| Review | Verdict | Acceptance / output |
|---|---|---|
| Architecture | PASS WITH OBSERVATIONS | User accepted; [review](../review/review-architecture.md). |
| Security posture | PASS WITH OBSERVATIONS | User accepted; [review](../review/review-security-posture.md). |
| Adversarial pass | PASS WITH OBSERVATIONS | User accepted; [review](../review/review-adversarial-pass.md) and [findings](../review/adversarial-findings.md). |
| Edge cases | PASS WITH OBSERVATIONS | User accepted; [review](../review/review-edge-cases.md) and [findings](../review/edge-case-findings.md). |
| Readiness | CONDITIONAL GO | User accepted 2026-10-15; [readiness verdict](../review/readiness-verdict.md). |

All review observations are carried as conditions in the readiness verdict. No design content was changed during review.

## Version log

| Version | Date | Summary |
|---|---|---|
| 0.1.0-design.1 | 2026-10-15 | Initial design authoring against requirements `0.1.0-req.1` and the confirmed brownfield architecture baseline. |
