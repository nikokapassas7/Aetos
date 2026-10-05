---
name: site-visit-web
description: Use when implementing or reviewing the Next.js web workspace for visit preparation, evidence review, exports, firm administration, or billing.
---

# Site Visit web work

1. Read `apps/web/AGENTS.md` and the relevant versioned guide under the repository root `node_modules/next/dist/docs/` before changing App Router code.
2. Keep server-rendered pages by default. Use client components for interactivity and Convex hooks, with a clear provider boundary.
3. Use the shadcn setup in `apps/web/components.json` and reuse components in `src/components/ui`. Follow its chosen base and preset when adding components; use Tailwind utilities and existing semantic theme tokens rather than introducing a second component system or scattered color values.
4. Put durable business rules, permission checks, and shared records in Convex; keep transient UI state local. Never trust a firm, project, or visit ID supplied by the browser without a server-side membership check.
5. Implement the requested behavior through the real UI and backend, including authentication and permissions where needed. Include loading, empty, error, and success states. Keep controls keyboard-accessible and label fields and validation errors.
6. Review AI proposals alongside original values and source media. Never present an AI proposal as an accepted engineering decision.
7. Keep exports editable and evidence-linked. Verify the actual output with a representative survey fixture before calling a deliverable complete.
8. Exercise changed screens in a browser and verify the request's acceptance criteria with the real data flow. Clearly label mock or disconnected previews; report how the user can try the working feature and any checks that remain blocked.

