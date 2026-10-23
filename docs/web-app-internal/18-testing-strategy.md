---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0, root@0.0.0, HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree contained uncommitted changes. -->
## 18. Testing Strategy

The repository includes one Playwright end-to-end smoke test using Desktop Chrome. It visits `/`, checks the logo, Home heading, sample-data notice, a sample project, and absence of an outdated heading; it also asserts no uncaught page errors. No unit or component test suite, coverage threshold, or dedicated accessibility test was found in the scoped test files.

**Evidence:** Playwright config, scenario, and npm scripts: [`playwright.config.ts`](../../playwright.config.ts), [`foundation.spec.ts`](../../tests/e2e/foundation.spec.ts), [`package.json`](../../package.json).

### 18.1 Testing Approach

| Layer | Tool found | Notes |
|---|---|---|
| Unit | None found | No unit-test script or unit-test files identified in scope. |
| Component | None found | No component-test runner or component tests identified. |
| E2E | Playwright | Single Chromium smoke test for the home screen. |
| Coverage threshold | Not configured | No coverage threshold identified. |

### 18.2 Running Tests

From the repository root, `npm run test:e2e` builds the web workspace and runs Playwright. `npm run check` chains formatting check, typecheck, lint, production dependency audit, and the E2E script. These are documented commands only; they were not executed as part of this documentation task.

### 18.3 Testing Examples

The actual E2E example is `tests/e2e/foundation.spec.ts`; it navigates to `/`, asserts rendered content via Playwright role/text locators, and checks captured `pageerror` messages are empty. There are no source-grounded unit/component examples to include.

**Evidence:** Test source: [`foundation.spec.ts`](../../tests/e2e/foundation.spec.ts).
