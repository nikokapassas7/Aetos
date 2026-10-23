# Existing artifact review

## Artifacts retained as inputs

- `docs/mep-project-delivery-concept.md` captures the live project equipment/spec record, room/system lookup, linked changes, MEP-native work coordination, and site reconciliation as supporting workflow.
- `docs/strategy-validation-session.md` records the original positioning and competitor exploration. Treat it as historical strategy input; competitor names and capability claims need current verification before use.
- `docs/mvp1-prd.md`, `docs/build-guide.md`, and `docs/product-rollout-plan.md` document earlier visit-led scope and implementation sequencing. They contain useful implementation constraints but their product center is now stale relative to the direction confirmed in this session.
- `docs/site-visit-workflow/requirements-package/` and `.framework-output/requirements/site-visit-workflow/` are a detailed A.I.D.E. package for the previous mechanical site-survey product. Preserve the feature ID and package history, but replace or mark superseded requirements rather than silently treating them as current.
- `docs/site-visit-workflow/solutions-package/` and `.framework-output/design/site-visit-workflow/` describe the earlier survey workflow. They are not approved design for the new scope and must be rebaselined before implementation planning.
- `.framework-output/implementation/site-visit-workflow/INC-001.md` through `INC-007.md` cover the earlier visit product. Do not reuse as a build plan without reassessing scope, dependencies, and current code.
- `presentations/mep-competitor-capability-harvey-ball.pptx` is a previous competitor slide. It compares product categories, but its capabilities and names should be refreshed from current official sources before the concept is presented externally.

## Reconciliation decision

Keep the existing active feature ID `site-visit-workflow` so its history and artifact tree stay intact. Rebaseline its title and content around MEP project delivery if the user later authorizes metadata edits; this requirements package uses the existing active path. Make the supersession explicit in change trackers. Do not delete historical artifacts.

## Naming note

The working feature folder retains the legacy slug even though the product direction has broadened. A future feature-registry migration could rename it, but that should be a deliberate history-preserving change rather than an incidental part of this package.
