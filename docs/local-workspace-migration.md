# Local workspace migration — 2026-10-23

Canonical development folder: `/Users/niko/Developer/Aetos`.
Knowledge base: `/Users/niko/Developer/aetos-flow-knowledge-base`.

The previous working folders under `/Users/niko/Documents/ChatGPT/` are iCloud-backed (their device/inode identities match the corresponding iCloud Drive paths). They were retained as migration backups. Do not develop in both copies.

Copied the repository including `.git`, ignored local environment settings, untracked UI/framework/product artifacts, and the sibling knowledge base. Compared SHA-256 contents/symlink targets for 3,954 files and confirmed identical Git status for both repositories. Branch and remote preserved. Reinstalled dependencies using the existing lockfile and rebuilt generated output locally; `node_modules`, `.next`, and TypeScript build caches were not copied. Existing relative knowledge-base paths still resolve.

This migration preserves uncommitted work; it does not create Git commits or claim a GitHub backup. Historical verification/architecture artifacts retain their original dates and provenance.

Codex's saved project path still points to the original folder. Application computer control was denied by the host; open the new local folder in Codex to switch the active project and filesystem access. Do not change iCloud account settings to perform this migration.

Migration verification: formatting, types, and lint pass. The production audit now reports a critical advisory for the pre-existing Next.js 16.3.8 dependency and recommends 16.4.3. The full check stops at that audit; dependency upgrades are kept separate from the filesystem migration. The independent backend suite passed (47 tests); production build and all 9 Chromium browser smoke tests passed from the local folder. New preview processes run from the local folder on ports 3000 and 3001. Initial loopback-only preview probes timed out. Restoring the repository’s normal server binding resolved this: the built preview sign-in responds HTTP 200. Interactive authenticated sign-in is not re-verified; the previously connected Chrome browser is unavailable. The browser smoke suite used its isolated port-3100 server successfully.
