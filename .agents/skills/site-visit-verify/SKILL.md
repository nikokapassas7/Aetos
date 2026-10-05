---
name: site-visit-verify
description: Use when verifying a completed product slice, preparing a release, or reviewing claims that the survey workflow works end to end.
---

# Site Visit verification

1. Check the request's observable acceptance criteria. Select the scenarios below that apply to the changed behavior; a small edit does not require testing the entire future product.
2. Run `npm run check` for code changes and relevant feature-specific tests. Add targeted tests for behavior that can fail independently of its implementation; use `convex-test` for backend authorization when customer-data functions exist.
3. Exercise changed UI in a browser using the implemented data flow. Check the main task and relevant loading, empty, error, and success states. Confirm persistence after reload when the feature saves data; mocked responses alone do not prove the feature works.
4. For customer data, test a second firm cannot read or mutate another firm's project, visit, evidence, or export, including guessed IDs and media URLs. Check signed-out access where relevant.
5. For capture, test denied permissions, storage failure, network loss, retry, app restart, duplicate submission, and mismatched equipment association on supported devices.
6. For AI, use representative readable, damaged, and ambiguous nameplates. Check that uncertain values stay proposed and that accepted values retain source attribution.
7. For deliverables, inspect an exported CSV and editable report with normal, changed, new, not-observed, and general-comment cases. Verify the report contains every surveyed asset and the source links work under the intended access policy.
8. Report what works and how the user can try it, followed by the checks actually performed and remaining limitations. Include device/build details when relevant. Missing configuration or access is an unverified step; a passing health query, types, or disconnected mock screen is not evidence of a completed workflow.

