# Codebase analysis — Site visit workflow

**Feature:** site-visit-workflow  
**Flow:** Brownfield  
**Source repo:** aetos-flow (/Users/niko/Documents/ChatGPT/Aetos)  
**Design:** 0.1.0-design.1  
**Requirements:** 0.1.0-req.1  
**Source inspected:** 2026-10-15 (client date)

## 1. Analysis boundary

### In scope

- apps/web/src/app/: current home dashboard, shared provider/layout, and future route-specific visit/workspace screens.
- apps/web/src/components/ui/ and apps/web/src/lib/: existing UI primitives and class helper.
- convex/: schema, typed server helpers, health query, and future domain functions. Generated files under convex/_generated/ are outputs and should be regenerated, not edited.
- tests/e2e/, playwright.config.ts, tsconfig.tests.json: current browser-test setup and foundation coverage.
- Root/workspace package manifests, .nvmrc, ESLint configs, and .github/workflows/checks.yml: commands and CI expectations.

### Out of scope for the first web implementation

- A mobile field app and durable device-side offline queue. These are later work and no mobile workspace exists.
- Production hosting, customer-data operations, and live evidence storage. They remain blocked on the design readiness conditions.
- The knowledge-base repo: it is outside the writable workspace and the design does not require its modification to plan this source repo.

## 2. Current code-level baseline

- The root npm workspace contains apps/web; the web app is Next.js App Router 16.3.8, React 19.3.0, TypeScript, and Tailwind CSS 4.3.3. Root scripts include npm run check; .nvmrc specifies Node 24. apps/web/AGENTS.md says to read the locally installed versioned Next.js guide before editing Next.js code.
- apps/web/src/app/page.tsx renders HomeDashboard directly. home-dashboard.tsx is a client component with inline typed fixture data, local search/filter state, summary metrics, and explicit “Sample data” messaging. There are no persistent project or visit routes today.
- apps/web/src/app/providers.tsx installs a shared ConvexProvider only when NEXT_PUBLIC_CONVEX_URL exists. backend-status.tsx queries only api.health.status; no customer data is loaded.
- convex/schema.ts is defineSchema({}). convex/health.ts exports the public fixed “ready” query. convex/_generated/ contains generated API/server/data-model files; source functions import generated server wrappers and the web uses the generated typed API.
- UI primitives are hand-maintained Base UI + CVA components in apps/web/src/components/ui/button.tsx and card.tsx; utilities use the @/lib/utils alias. Dashboard-specific components and design remain colocated in apps/web/src/app/home-dashboard.tsx.
- Existing browser coverage is one Playwright test in tests/e2e/foundation.spec.ts. It checks the preview dashboard, sample-data warning, representative content, and browser console errors. playwright.config.ts builds/serves the production app on port 3100 in Chromium.
- Root npm run check runs formatting, web/Convex/test typechecks, lint, production dependency audit, a web production build, and Playwright E2E. GitHub Actions installs Node from .nvmrc, installs Chromium, and runs that command on push/PR.

## 3. Existing patterns and constraints

| Concern | Observed pattern | Representative source |
|---|---|---|
| Next.js routing | App Router, route entry files under apps/web/src/app; root page imports a screen component. | apps/web/src/app/page.tsx, layout.tsx |
| Client state | React local state for filtering/search; static data lives in module-level typed arrays. No global store is configured. | apps/web/src/app/home-dashboard.tsx |
| UI | Tailwind utility classes, CSS custom-property theme, Lucide icons, locally-owned Base UI primitives. | globals.css, components/ui/button.tsx, card.tsx |
| Convex wiring | Typed generated API and server wrappers; provider is conditional on the public Convex URL. | app/providers.tsx, app/backend-status.tsx, convex/health.ts |
| Data validation/auth | No customer schema, domain validators, authentication, membership model, or access helper exists yet. | convex/schema.ts, convex/health.ts |
| Errors/loading | Existing screen has a no-matching-projects empty row; health widget has an undefined/loading state. No reusable customer-data error pattern exists. | home-dashboard.tsx, backend-status.tsx |
| Tests | Playwright E2E with role/name locators and explicit console-error collection; no unit/component test runner or Convex test harness is selected. | tests/e2e/foundation.spec.ts, playwright.config.ts |
| CI and formatting | Prettier check, strict TypeScript, ESLint, npm audit, Next production build, browser E2E. | package.json, .github/workflows/checks.yml |

## 4. Planned integration points

1. Replace or evolve the root preview page only when a new authenticated/data-backed home increment is ready; preserve the explicit sample-data distinction until then.
2. Add route-local UI under apps/web/src/app for sign-in, projects, visits, preparation, review, deliverables, and firm access only as their increments require. Keep UI primitives in src/components/ui when genuinely reusable.
3. Extend convex/schema.ts and add domain modules such as firms/memberships, projects/visits, equipment, evidence, and deliverables in convex/. Put firm/visit authorization and transitions in Convex, not duplicated in route code.
4. Use apps/web/src/app/providers.tsx for shared Convex client integration. Do not connect protected screens before identity and server authorization are implemented.
5. Extend tests/e2e/ and the existing Playwright config for observable user flows. Add a Convex/backend test harness only after selecting one compatible with the installed Convex version; no existing helper is present.

## 5. Test conventions and risks

- The single existing E2E test is the only established automated user-flow convention. It is the regression test at risk if the home preview changes.
- The current browser suite launches a production build and only Chromium Desktop Chrome. It needs an explicit preview/data-fixture boundary for unauthenticated work; it must not use real customer data.
- npm run check is the repository gate and should run under Node 24. The current design session previously observed Node 22, so execution must select Node 24 before claiming the full check passed.
- No dedicated unit/component or Convex database test dependency is configured. The implementation plan should make test-harness setup a prerequisite increment or keep early UI work testable with the existing browser harness; do not invent command names before adding a runner.
- Repository guidance requires a focused browser walkthrough including failure states for meaningful UI changes. It also prohibits protected customer data before sign-in and firm-level checks, requires human review of AI suggestions, truthful evidence lifecycle states, strict TypeScript/no any unless justified, and no secrets/evidence in logs.

## 6. Integration strategy

Build in narrow slices against the real Next.js and Convex boundaries. Use clearly labeled synthetic/demo data only for isolated visual workflow work. Establish identity and firm authorization before connecting any customer records or files. Add the shared Convex schema and functions incrementally; regenerate convex/_generated with the repository codegen command rather than editing generated files. Keep the field app, production hosting, and evidence provider out of the first executable web slice until their explicit gates are met.

## 7. Source map for future increments

| Capability | Likely source locations | Existing implementation? |
|---|---|---|
| Home / work overview | apps/web/src/app/page.tsx, home-dashboard.tsx, future route-local components | Preview dashboard with fixtures only |
| Shared web provider/layout | apps/web/src/app/providers.tsx, layout.tsx | Convex provider and metadata exist; no auth |
| Firm identity/access | New Convex auth configuration/functions plus sign-in and firm routes | No customer implementation |
| Visit/equipment data | convex/schema.ts, new projects.ts / visits.ts / equipment.ts modules, new route components | None |
| Evidence upload/review | New Convex evidence module, web review UI, chosen storage adapter | None; device offline queue deferred |
| Deliverables | New Convex deliverables module and route UI | None |
| Browser verification | tests/e2e/, playwright.config.ts | One foundation smoke test |

## 8. User-facing scope note

This analysis is based on the checked-in and working-tree source inspected for planning. It describes where future code can fit; it does not claim any site-visit workflow capability is already built.
