---
name: framework-navigator
description: "Use when the user asks for help choosing or finding a skill, says 'help', 'what's next', 'what should I do next', 'what's my best option', 'how do I…', 'where do I start', 'I'm not sure which skill', 'what skills are available', 'show me the catalog', 'list all the skills', or describes a goal in plain English instead of invoking a specific skill (e.g. 'I want a quick change to this project', 'I want to RE this API into the global KB', 'help me write requirements'). Routes to the right skill based on workspace state and goal description; supports goal mode (state probe + match + recommend) and catalog mode (stage-grouped listing). Reads project.toml and on-disk artifacts, then names exactly one downstream skill and the trigger phrase to invoke it. Never performs the work itself."
---

<!-- aide:generated-shim -->

# framework-navigator (discovery shim)

> This is a generated discovery shim. The canonical skill content lives at:
>
> **`AIDE/.agents/skills/meta/framework-navigator/SKILL.md`**
>
> Load that file for the full SKILL.md (Overview, When to use, Workflow, Output, etc.).
