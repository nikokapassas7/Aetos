# 13. Deployment and DevOps

## 13.1 Environment strategy

| Environment | Purpose | Current/target status |
|---|---|---|
| Local development | UI/backend development with synthetic data | Exists; `.nvmrc` expects Node 24; current session uses Node 22. Convex dev URL is local configuration. |
| Preview/test | Review a branch and run browser checks using synthetic accounts/data | Recommended before an external pilot; host and deployment automation are not selected. Must use an isolated Convex test deployment and no production customer data. |
| Production | Customer-facing service | Does not exist. Host, region, domain, backup, monitoring, data lifecycle, and operations owner are open gates. |

## 13.2 CI and release flow

Current GitHub Actions checks run code verification on pushes/review requests; they do not deploy. Keep the first release process reviewable: feature branch → project `npm run check` under Node 24 → browser workflow verification against isolated test data → human release approval → controlled deployment. Add deployment automation only after the host/environment strategy is selected. Keep environment secrets in the host's secret manager and separate per environment.

## 13.3 Runtime and storage

No Docker/container/orchestration requirement is present. Prefer managed hosting compatible with Next.js and the selected Convex production service; do not introduce Kubernetes or container infrastructure without a need. Keep uploaded evidence and Convex application metadata under the selected provider's documented data residency, retention, encryption, and backup controls.

## 13.4 Rollback and schema changes

- Web rollback: redeploy the last known-good build from the approved commit.
- Convex functions/schema: deploy additive compatible changes first; coordinate client deployment and avoid destructive schema changes until old clients and records are safe.
- Data changes: include a reviewed forward-repair/rollback plan for migrations or backfills; preserve published deliverable revisions.
- Evidence storage: deletion/restore procedures must cover both metadata and file bytes.
- Rehearse rollback and recovery before external pilot; no recovery target is set yet.

**Trace:** architecture baseline; NFR-AVAIL-01; NFR-OPS-01; repository release process and Node 24 constraint.
