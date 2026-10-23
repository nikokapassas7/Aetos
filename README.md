# Aetos Flow

A web-only Next.js and Convex foundation for Aetos Flow: a project workspace for MEP design teams built around a live, source-linked equipment and specification record organised by room and system. Site visits feed evidence into that record. Signed-in firm workspaces, team access, project equipment registers, source-linked specification values, visit preparation, evidence upload and suggestion review exist in development. Room/system lookup, import into the project record, change review, exports, AI extraction, the mobile field app and billing are not built yet.

Start with [product direction](docs/product-direction.md). Earlier visit-first documents are in `archive/visit-first/` for history only.

## Collaborate on GitHub

A hosted website is not required for another developer to build the product. The repository is private on GitHub; a collaborator needs repository access and a local development backend.

1. The owner invites the collaborator to the **private GitHub repository** with write access. Keep `.env.local` files and deployment keys out of Git; the example environment file documents the public URL the web app needs.
2. The shared Convex project is [Site Visit](https://dashboard.convex.dev/t/site-visit/site-visit) in its own `site-visit` team. Invite the collaborator as a **Developer** from the [team Members page](https://dashboard.convex.dev/t/site-visit/settings/members). Each developer should use their own cloud development deployment in this project; do not share deployment credentials or use production. An anonymous local deployment can still run the scaffold, but its data is confined to that computer.
3. Protect `main` with pull requests, the passing GitHub **Checks** workflow, and an owner review where the GitHub plan supports those rules. If private-repository protection is unavailable, enforce the same process manually until it can be enabled. The committed workflow runs `npm run check` on pushes and pull requests. Treat review and browser verification as part of the merge decision, since the current smoke test only proves the scaffold renders.
4. Have the collaborator follow [Local setup](#local-setup), then build one complete feature per branch and pull request. The [agent guidance](AGENTS.md) and repository skills define code placement, access rules, and verification. The [product direction](docs/product-direction.md) and rebaseline increment plan define the sequence.

If a URL for stakeholders is needed later, use a separate hosted preview and development data. This scaffold does not yet have customer sign-in or firm authorization, so do not treat a hosted preview as a customer-ready release.

## Local setup

1. Get access to the GitHub repository from its owner. Clone it using GitHub's **Code** URL (`git clone <repository-url>`), then open the whole cloned folder in Codex, not just `apps/web`.
2. Install Node.js 24 (see `.nvmrc`) and run `npm ci` at the repository root: the folder containing this README and the root `package.json`.
3. Run `npm run dev:backend`. Sign into your own Convex account if prompted, choose the existing `site-visit` team and `site-visit` project, and create or select your own **cloud development deployment**. Confirm the selection before syncing code; do not select production or create another project. If this checkout was previously connected to another deployment, run `npx convex dev --configure existing --once` first to reselect the project. The CLI writes the root `.env.local` and generates the typed API in `convex/_generated/`.
4. Put that deployment URL in `apps/web/.env.local` as `NEXT_PUBLIC_CONVEX_URL=...`. See `apps/web/.env.example` for the variable name. Each developer configures their own local environment files.
5. Leave the backend running. In another terminal run `npm run dev:web`, open the URL it prints, and confirm the page says **“Shared backend: ready.”** This verifies the live connection.
6. Run `npx playwright install chromium` once, then `npm run check` before committing code changes. The smoke test checks that the page renders; it can pass without a backend connection, so also perform the connection check above.

After opening the folder, you can give Codex this setup request:

> Help me run this repository locally. Read the repository instructions, check Node.js, install dependencies, and connect to the existing Site Visit Convex project in the `site-visit` team using my own cloud development deployment. Let me complete account sign-in if needed. Start the web app, verify “Shared backend: ready.” in the browser, run the checks, and explain how I reopen it next time.

The root `.env.local` and web `.env.local` files are ignored. `convex/_generated/` is committed so a fresh checkout can typecheck. GitHub Actions runs the same `npm run check` pipeline, including a production dependency audit and Chromium smoke test, on push and pull request. Dependabot proposes weekly npm and GitHub Actions updates after the repository is published. The current health query is intentionally public and contains no customer data. Convex Auth is planned for customer sign-in but is not installed or configured yet; developer login to the Convex CLI is separate.

## Building with Codex or Claude

The recommended first feature is customer sign-in, firm creation, and firm isolation. First decide the initial sign-in method and how engineers join a firm, then record those decisions in the PRD. Those product choices are still open; the agent should not silently invent them.

Describe each feature in ordinary language, for example: “An engineer can sign in, create a firm, and see only that firm's records.” The repository instructions tell the coding agent to turn that into observable acceptance criteria, make routine technical choices, and implement the smallest complete feature. If it needs persisted data, that includes the Convex functions and firm permissions; if it needs interaction, that includes the real web UI and its loading, empty, error, and success states.

Ask the agent to finish by running `npm run check`, exercising the changed flow in a browser, and telling you exactly how to try it. A screen with mock data or a login form without working authentication is only a prototype. The first customer-data feature should establish customer sign-in and firm isolation before project records or media are exposed.

For each feature, ask the agent to work on a separate feature branch, then commit and push the changes and open a pull request for review. The pull request should explain what works, how to try it, checks performed, and any remaining limitations. Agree with the repository owner who reviews and merges changes.

## Repository layout

| Path | Responsibility |
|---|---|
| `apps/web` | Web workspace, review, exports, and firm administration |
| `convex` | Shared schema and backend functions |
| `.agents/skills` | Versioned, task-specific instructions for coding agents |
| `docs` | Product overview, PRD, post-MVP backlog, and build guide |

The root [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md) keep the architecture and product rules close to the code.

