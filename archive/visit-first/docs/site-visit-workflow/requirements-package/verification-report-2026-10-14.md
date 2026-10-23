# Source verification — Site visit workflow requirements package

**Date:** October 14, 2026  
**Scope:** Full requirements, concise design, and initial implementation plan  
**Package:** [Enhancement spec index](../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)  
**Result:** Pass with observations

## Universal checks

- **Completeness:** All 27 composition blocks are marked Complete or documented N/A. The 26 section documents are non-empty. The full-structure index has 30 internal links and all resolve.
- **Accuracy:** Five representative current-state claims were checked against repository source (see below). Confirmed product decisions are distinguished from current implementation.
- **Consistency:** Requirements, architecture, data, security, testing, and implementation plan consistently state that customer auth, firm authorization, survey workflows, field app, and evidence processing are not implemented yet. Open vendor/platform/lifecycle decisions remain labeled open.
- **Change tracking:** The item change tracker has continuous rows 1–136 before this verification entry; the acceptance criteria and later design/planning artifacts are represented. No `[NEEDS CLARIFICATION]` or `UNVERIFIED` marker remains.

## Source spot checks

| Claim | Source checked | Result |
|---|---|---|
| The repository currently has a web-only Next.js scaffold; the mobile field app is later work. | `docs/build-guide.md:3` | Confirmed. |
| Customer authentication and firm authorization are not implemented. | `docs/build-guide.md:3`; `convex/schema.ts:1-4` | Confirmed; schema is currently empty. |
| Convex currently exposes a health-status query, not survey data functions. | `convex/health.ts:1-9` | Confirmed. |
| Convex Auth is planned rather than configured. | `docs/build-guide.md:45-47`; `apps/web/.env.example` | Confirmed. |
| The web home route renders the sample dashboard, and the project stack versions match the package description. | `apps/web/src/app/page.tsx:1-5`; `apps/web/package.json:16-20` | Confirmed. |

## Observations for formal review

1. The feature scope intentionally includes the planned field app and offline saving, but supported mobile platforms, storage provider, restart/retry guarantees, and cleanup behavior remain open. Treat them as design decisions before committing to field release behavior.
2. Authentication and firm access are blocking prerequisites for customer data. Convex Auth is a planned direction only; compatibility must be verified before implementation.
3. `INC-001` represents a large end-to-end feature. If implementation cannot be delivered and verified as one reviewable slice, decompose it into smaller increments while preserving dependency order and the security gate.
4. Legal/privacy duties, data retention, backup/recovery, detailed administrator visibility, equipment-import formats, and publication/version behavior need decisions before the dependent production/pilot use.

No source contradiction was found in the spot checks. This verification does not establish that the feature is implemented or that runtime checks pass; it is a documentation-to-source review only. Formal AIDE package review remains pending.
