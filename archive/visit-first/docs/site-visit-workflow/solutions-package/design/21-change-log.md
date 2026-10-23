# Change log — Site visit workflow design package

## Header

| Field | Value |
|---|---|
| Artifact | Aetos Flow — Site visit workflow design package |
| Artifact type | Brownfield design package |
| Current source version | 0.1.0 (`apps/web/package.json`) |
| Current requirements version | 0.1.0-req.1 |
| Current artifact version | 0.1.0-design.1 |
| Stage / skill of record | Design / `create-design-package` |

## Parts affected

| Value | Meaning |
|---|---|
| api | Convex operations and client/server contracts |
| ui | Web routes, dashboards, review, and deliverables |
| auth | Customer identity and firm access |
| data | Visit, equipment, evidence, decision, and output records |
| config | Runtime, provider, and environment choices |
| build | Verification and release process |
| infra | Storage, deployment, monitoring, and operations |
| docs | Design package, traceability, and user guidance |

## 0.1.0-design.1 — October 15, 2026

| # | Date | Change Type | Parts Affected | Section / File | Description | Source Version | Verified |
|---:|---|---|---|---|---|---|---|
| 2 | 2026-10-15 | Addition | docs, config, data, auth, infra | `verification-report-2026-10-15.md` | Verified package completeness, accuracy, cross-section consistency, and change tracking; recorded four open-decision observations. | `0.1.0-req.1`; working-tree source checked 2026-10-15 | ✅ Source checked; observations remain |
| 1 | 2026-10-15 | Addition | api, ui, auth, data, config, build, infra, docs | Design sections 00–21 | Initial full design package from requirements `0.1.0-req.1` and confirmed architecture baseline; vendor and pilot gates remain explicit. | 0.1.0-req.1 | 🔵 Awaiting formal design review |

## Cross-section synchronization checked

- API operations align with the web and backend responsibilities.
- Database entities align with requirements data; paired publication has a package record and a backend atomicity rule.
- Security and integration sections agree that Convex Auth/file storage remain unselected and protected customer data stays gated.
- UX, dashboard, workflow, and test sections use the same evidence and deliverable states.
- Deployment and NFR sections avoid unsupported numeric performance/availability promises.
