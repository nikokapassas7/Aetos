# Source verification — Site visit workflow design

**Package:** `.framework-output/design/site-visit-workflow/site-visit-workflow-design.md`  
**Package type/scope:** Full brownfield design package  
**Source access:** Aetos Flow repository and its approved requirements package are available in this workspace; official Convex/Node documentation was checked for volatile provider/runtime claims.  
**Result:** PASS WITH OBSERVATIONS  
**Counts:** 4 checks passed, 0 failures, 4 open-decision observations.

## Universal checks

| Check | Result | Evidence |
|---|---|---|
| Completeness | PASS | All 18 design sections plus executive summary, scope result, tracker, assembled package, and compatibility alias exist with non-trivial content. |
| Accuracy | PASS WITH OBSERVATIONS | Five representative claims were re-read against source (listed below); claims about unbuilt capability are consistently labeled as target design. |
| Cross-section consistency | PASS | Frontend/API/backend/database/security/workflow sections agree on Convex authorization, evidence state meanings, and immutable published revisions. The paired publication choice is marked as a recommendation rather than a confirmed requirement. |
| Change tracking | PASS | Design tracker records requirements version `0.1.0-req.1`, architecture baseline, 17 tracked decisions, completeness status, and verification activity. |

## Source spot checks

| Claim checked | Source read directly | Result |
|---|---|---|
| Current code is a sample dashboard; no site-visit domain data exists. | `apps/web/src/app/page.tsx`, `apps/web/src/app/home-dashboard.tsx`, `convex/schema.ts`, `convex/health.ts` | Confirmed: dashboard data is in-memory sample content; schema is empty; only health query returns a fixed `ready` literal. |
| Pinned web/backend stack versions in design. | `package-lock.json`, `apps/web/package.json`, root `package.json` | Confirmed: Next.js 16.3.8, React 19.3.0, Convex 1.46.0, TypeScript 5.9.3, Tailwind 4.3.3, Playwright 1.63.0. |
| Node 24 is the project runtime requirement and Node 24.22.0 is the selected concrete patch. | `.nvmrc`; [official Node.js release list](https://nodejs.org/en/blog/release) | Confirmed: project requests major 24; Node's official release page lists 24.22.0 as LTS on 2026-10-14. The active shell is Node 22.22.3, so it does not meet the project requirement. |
| Convex File Storage and Convex Auth are documented implementation directions, not current functionality. | `docs/mvp1-prd.md`, `docs/build-guide.md`; [Convex File Storage](https://docs.convex.dev/file-storage/overview); [Convex Auth](https://docs.convex.dev/auth/convex-auth) | Confirmed: product docs name both directions but say they are not implemented. Convex documentation warns normal storage URLs are bearer-accessible and marks Convex Auth beta/Next.js server integration as still developing. |
| Data/history and publication rules remain partly open. | Requirements `09-data-requirements.md`, `06-business-rules.md`, `14-solution-architecture.md`, and `readiness-verdict.md` | Confirmed: equipment history, file lifecycle, and post-publication revision rules need design; paired schedule/report publication is a new recommendation and is clearly flagged for owner confirmation. |

## Observations carried to design review

1. **Customer identity provider:** Convex Auth is the planned project direction, but its current beta status and Next.js integration state should be considered before the authentication increment. No provider is claimed as selected.
2. **Evidence storage and downloads:** Convex File Storage is the PRD's initial direction, but file-size/volume, recovery, lifecycle, and download authorization need validation. Do not share bearer-accessible links where access revocation is required.
3. **Paired publication:** Atomic schedule/report publication is recommended to prevent partial official output. The user confirmed distinct In Review and Published states but did not yet confirm whether the outputs publish together; confirm before implementation.
4. **Pilot readiness:** Hosting, privacy/data lifecycle, monitoring, and operations ownership remain open gates before real customer evidence or an external pilot.

## Limitations

The canonical AIDE `verify-source` skill references `verify-checklist.md` and `package-type-checks.md`, but those reference files are not present in this installed AIDE folder. The universal checks and direct source spot checks above were completed using the workflow described in the skill itself. No application tests were run; this was a documentation verification task.
