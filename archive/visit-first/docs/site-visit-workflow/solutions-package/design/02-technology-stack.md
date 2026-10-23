# 2. Technology stack

The table pins the stack already present in the lockfile. Planned technologies are called out separately and are not treated as installed or approved.

## 2.1 Pinned current stack

| Layer | Technology | Version | Status / purpose |
|---|---|---:|---|
| Runtime | Node.js | 24.22.0 | Design recommendation aligned with `.nvmrc` major 24; current execution shell is 22.22.3 and must switch before implementation checks. Official Node release listing identifies 24.22.0 as LTS on 2026-10-14: [Node.js releases](https://nodejs.org/en/blog/release). |
| Language | TypeScript | 5.9.3 | Locked version for web/backend/test type checking. |
| Web framework | Next.js App Router | 16.3.8 | Existing web workspace. |
| UI library | React / React DOM | 19.3.0 | Existing web workspace. |
| CSS | Tailwind CSS | 4.3.3 | Locked project version. |
| Backend | Convex | 1.46.0 | Existing client/server package and generated typed API. |
| Web build | Next.js build with webpack | 16.3.8 | Existing `build:web` script uses `next build --webpack`. |
| Package manager | npm | 10.9.8 observed | `package-lock.json` and npm workspaces are in use; the repository does not declare an exact `packageManager` field. Pin npm with Node/tooling setup before implementation if reproducibility requires an exact package-manager version. |
| UI primitives/icons | `@base-ui/react`, `lucide-react` | 1.8.0 / 1.51.0 | Existing locked dependencies; use established components and local patterns. |
| Formatting/lint | Prettier / ESLint | 3.9.9 / 9.39.5 | Existing project checks. |
| Browser verification | Playwright | 1.63.0 | Existing end-to-end test dependency and root check. |
| CI | GitHub Actions | Workflow-defined | Existing workflow runs checks; does not deploy. |

## 2.2 Persistence and integrations

| Concern | Design position |
|---|---|
| Structured application data | Convex managed database via Convex 1.46.0. The service does not expose a separately pinned database-engine version in this repository. Do not add PostgreSQL or another database without a stated need. |
| Evidence file storage | Recommend evaluating Convex file storage first because the PRD selects it as the initial approach. Treat it as pending confirmation against evidence size/volume, offline transfer, authorized retrieval, retention, and backup. No file-storage code exists. |
| Customer identity | Convex Auth is planned in build guidance but not configured. Exact dependency version and production identity setup remain open until auth milestone/design decision. |
| Cache, event bus, search service | None selected or required by current requirements. |
| Field-app framework | Later milestone; Expo/React Native is described in PRD/build guide but platform and version are not approved by this feature design. |
| Hosting | Not selected; current app is local-only. |

## 2.3 Conventions

- Use the generated typed Convex API; shared access and business rules live in Convex.
- Use strict TypeScript and avoid `any` without a specific documented reason.
- Follow the existing `@/` import alias and local UI component patterns.
- No new state-management, database, API gateway, cache, or UI library is introduced by this design.
- Verify application code under Node.js 24.22.0 (or a later approved 24.x patch) rather than the current Node 22 shell.

## 2.4 Version evidence

Package versions were read from `package-lock.json` on 2026-10-15. Node's exact patch recommendation uses the [official Node.js release page](https://nodejs.org/en/blog/release). Requirements trace: repository Node 24 instruction, architecture baseline, and CON-003 (Convex shared backend); performance and scale remain open per NFR-PERF-01/02 and the scalability subsection of NFRs.
