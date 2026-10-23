---
name: update-knowledge-base
description: "Use when a feature has just shipped and the KB must be brought back into sync — invoked as the closing step of execute-increments or execute-quick-change. Updates only the components matched by the diff, appends to change-tracker, emits an ADR if a threshold is crossed, and incrementally regenerates graph.json and the capability index. Never re-runs a full build."
---

<!-- aide:generated-shim -->

# update-knowledge-base (discovery shim)

> This is a generated discovery shim. The canonical skill content lives at:
>
> **`AIDE/.agents/skills/knowledge-base/update-knowledge-base/SKILL.md`**
>
> Load that file for the full SKILL.md (Overview, When to use, Workflow, Output, etc.).
