# Operations and deployment design

## Current posture

The repository includes development scripts for Next.js and Convex and local test/build checks. This design does not verify production hosting, backup, monitoring, recovery, or support readiness. Do not place real client drawings/specs into the development deployment.

## First build environment

- Continue local web + Convex development deployment and the existing development identity integration.
- Use synthetic/created sample project records or redacted artifacts only.
- Keep secrets in existing approved environment handling; never commit credentials or real client source files.
- Ensure migration/import runs against isolated test data and supports dry-run/reporting before any migration against user data.

## External pilot gate

Before inviting a firm to use actual project material:

1. Select production hosting and production identity/account-recovery settings.
2. Review firm/project authorization and file access for every new data domain.
3. Confirm customer contract/data classification, storage region, retention/deletion, backup/recovery, and incident contact.
4. Assign operating owner, monitoring/alerting path, support response, and database/file recovery procedure.
5. Verify dependency/security audit and end-to-end authorization workflow.
6. Define data export/deletion and how pilot data is removed at end of trial.

## Deployment approach

Keep the single web/Convex deployment model. Avoid separate workers/services until import processing volume or integration workloads require them. If parsing moves to background jobs, make operations idempotent, store processing state, expose retry, and retain the original input.

## Recovery and deletion

Retention period, recovery point/time objectives, and customer deletion commitments are unresolved; no numeric values are asserted. Specify them during pilot readiness design. Product must support user-visible failure state and safe retries even before formal SLOs are defined.
