# Capability map

Planning view of every Aetos Flow capability as a Kanban board (Needs decision, Planned, In progress, In review, Built), plus tree, mind map, doc issues and a "what next" note. The product itself is not a Kanban tool; this is only a status view.

**Live page:** https://claude.ai/artifact/T3Hp1HhKDrHtAA5XYXxA7i (private; ticks are stored with the page).

## Source of truth

`status.json` in this folder. Edit it when work lands:

- Change a feature's `status` to one of `planned`, `progress`, `review`, `built`, `unclear`.
- Update its `evidence` text (name the Convex function, screen or test).
- Keep feature and issue `id`s stable. Saved ticks are keyed by id.
- Add new features under the right area, and add a line to `history` (newest first).
- Set `updated` to today's date.

Status should follow the rebaseline [increment status](../../.framework-output/implementation/site-visit-workflow/rebaseline/increment-status.md). Do not mark a feature `built` before its increment's human gate passes; use `review` until then.

## Refresh the page

```bash
python3 docs/capability-map/build.py /tmp/aetos-capability-map.html
```

Then publish that file with the Artifact tool to the live URL above (`url` set, same `file_path`). The build script checks statuses and duplicate ids. `template.html` holds the layout; change it only to change the page design.

## When to refresh

After finishing or changing any increment (INC-xxx), or any decision that moves a feature between columns. Any thread can do it.
