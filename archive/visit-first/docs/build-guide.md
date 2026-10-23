# Build guide: from scaffold to a paid Site Visit pilot

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [product-direction.md](product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

This is an implementation sequence, not a statement that the product is finished. The repository currently has a **web-only** Next.js app and a Convex backend. The Expo/React Native field app is part of the full product but has not been scaffolded yet. Clerk development sign-in is connected to Convex, and the product owner has created a development account and firm workspace. Firm owners and administrators can manage team access and use the engineering preparation workflow across their firm; engineers can create projects and visits and access only their own visits. A hands-on owner workflow review with a representative CSV remains. Survey capture, durable offline storage, AI processing, reconciliation, deliverables, billing, and production readiness must each be implemented and verified.

Use the [PRD](mvp1-prd.md) for product requirements and the [overview](product-overview.md) for the product explanation. The initial mobile platforms, exact offline guarantees, permissions, report format, and billing approach remain decisions to resolve. Record decisions in the PRD when agreed; do not quietly convert recommendations into commitments.

The baseline founder-confirmed project-to-publication flow is documented in [baseline-site-visit-workflow.md](baseline-site-visit-workflow.md). Keep visit lifecycle, upload status, AI processing, review state, and publication version as distinct concepts.

## Current MEP workspace execution status — 2026-10-20

The active product direction is a project-owned equipment/specification record, with source-linked history and room/system context. The ordered build plan is the [MEP rebaseline](../.framework-output/implementation/site-visit-workflow/rebaseline/implementation-package.md); the historical survey-pilot guidance below remains supporting context.

- INC-001: completed and owner-reviewed. Projects and equipment exist without a visit, with firm/project checks and creation audit events.
- INC-002: implemented in development; automated and signed-in synthetic workflows pass; owner human review pending. Open an equipment record’s specifications for typed values, source revision/date/citation, manual source checks, current approved values and immutable history. Owners/admins approve; project engineers propose. Source availability is manually checked, not monitored; external source systems retain their own file access controls. No file ingestion or unit conversion is included here.
- Import/legacy bridge and room/system lookup follow next. Assignments, readiness, site reconciliation and package/transmittal logging retain their later order. The project workflow is not a Kanban board.
- `npm run check` currently includes Convex tests as well as format, types, lint, production audit, build and browser smoke tests. Signed-in data workflows additionally require real-browser verification. No production/customer-data readiness is claimed.

## 1. Validate the job and choose a small pilot

Before building the entire workflow, interview 6–10 engineers or owners across several mechanical engineering firms. These counts and the gates below are suggested experiment targets, not evidence of market demand.

- Observe a recent survey from preparation through delivery. Ask for a redacted equipment schedule, representative photos, and the actual report table the firm uses.
- Measure time spent preparing, capturing, sorting, transcribing, reviewing, and assembling deliverables. Include work done outside the proposed app.
- Identify the buyer, survey frequency, current tools, approval process, and who benefits financially from saved time.
- Compare the same sample workflow with existing tools such as [GoReport's MEP survey](https://goreport.com/commercial-solutions/mep-asset-survey/) and [Smart Plan Survey](https://smartplan.software/smartplan-features). A claim of AI extraction alone is insufficient differentiation.
- Recruit three firms willing to supply sample data and run supervised pilots. Agree who will review findings and what a useful export looks like.

**Decision gate:** proceed with the survey product if several firms describe the same expensive problem, can supply examples, and commit time to a trial. If demand concentrates on a different workflow, revise the scope before expanding the scaffold. Compliments and a waitlist alone are weak evidence.

Choose one initial mobile platform, two or three common equipment categories, one report-table format, a typical visit size, and a maximum pilot visit size. Test these bounds instead of promising support for every building and machine.

## 2. Make the development foundation repeatable

The intended responsibilities are:

| Location                        | Responsibility                                                                                 |
| ------------------------------- | ---------------------------------------------------------------------------------------------- |
| `apps/web`                      | Firm administration, projects, CSV import, review, and exports                                 |
| `apps/mobile` (later milestone) | Visit preparation download, equipment selection, photos and notes, coverage, and upload state  |
| `convex`                        | Shared data, authorization, storage access, processing jobs, accepted changes, and export data |

Follow the root [local setup instructions](../README.md#local-setup) for Node.js, Convex configuration, development commands, and checks. Keep development and production accounts and data separate. When the mobile app is added, confirm that its configured development backend is reachable from a physical phone; the phone's `localhost` refers to the phone.

Signing into the Convex CLI connects the developer to backend deployments. It does not sign customers into the Site Visit application or establish firm permissions.

The web app uses TypeScript, Tailwind CSS v4, and a local shadcn/ui setup in `apps/web/components.json`. Add only the components a feature needs; keep them in the web app. `npm run check` runs formatting, types, lint, a production dependency audit, a production web build, and a Chromium smoke test. The production build uses Next.js's supported Webpack mode so it also runs in managed coding environments; local development keeps Next.js's default Turbopack mode. Install the test browser once with `npx playwright install chromium`. The GitHub workflow runs the same checks. This smoke test does not prove mobile capture, tenant isolation, or complete backend behavior; add `convex-test` and two-firm authorization tests with the first customer-data functions. Convex development commands synchronize backend code, so confirm the selected development deployment before running them.

**Acceptance:** another developer can clone, configure, and launch the web app and development backend using documented steps. Generated types resolve, type checks and web build pass, and setup does not depend on a path under the original developer's home directory. Mobile setup will be checked when that milestone is implemented.

Keep implementations understandable: focused components, plain TypeScript domain functions, and small shared helpers where there is actual reuse. Add a shared package only when code needs sharing; web and native screens can remain separate.

## 3. Establish identity and firm isolation

Clerk is selected for development identity because it supports the current Next.js app and planned Convex integration. This is not a claim of production readiness. Development sign-in and firm membership boundaries are implemented and verified with synthetic tests. Project, visit, and equipment-list records are enabled only in the connected development environment and are protected by server-side firm and lead-engineer checks. Account recovery, production identity settings, and the planned field-client path must be evaluated before external customer use.

- Clerk is connected for development. Keep credentials in ignored local settings; never commit or paste secret keys. Before enabling customer records, configure the production issuer and verify sign-in, sign-out, account recovery, and firm boundaries with synthetic data.
- Define firm membership and ownership using the verified provider subject resolved from Convex auth, including firm creator and visit-owner references. Keep membership and role checks in Convex; do not trust a client-supplied user, firm, or role value.
- Implement sign-in, sign-out, session restoration, and clear authentication failures. Use the supported secure token cache on mobile.
- Establish firm creation, individual membership, owner/member capabilities, and visit ownership in Convex. The development app supports workspace setup, team invitations, role changes, and member deactivation. Verify invitation acceptance and extend the same identity/membership rules when the mobile client is built.
- Enforce authorization inside every relevant backend entry point. A client-supplied firm ID or a hidden button does not establish permission.
- Apply the same authorization to evidence upload, media retrieval, processing requests, and exports. Derive access through the associated firm/project rather than trusting an arbitrary storage ID.

**Acceptance:** one person can sign in and use authorized firm data on the web. Automated tests using two firms prove that one firm cannot access or change the other firm's records added in this milestone. Test signed-out requests and a removed member. Extend these isolation checks to projects, visits, equipment, media, and exports as those resources are built, and to mobile when it is added, including treatment of already-downloaded evidence after sign-out or membership revocation.

**Gate:** do not place real customer evidence in the app until this boundary works. Start with synthetic or appropriately redacted fixtures.

## 4. Build projects, visits, and equipment import

- Implement project/visit creation and a searchable equipment register. Preserve stable internal IDs independently of editable equipment tags.
- Add equipment type, location, source-row identity, original imported values, and explicit reviewed values. Preserve raw source columns needed for round-trip export.
- Support the chosen CSV structure, column mapping, preview, validation, and a confirm step before committing an import.
- Specify duplicate-tag behavior, missing tags, units, blank cells, and leading zeros in identifiers. Keep model and serial numbers as text.
- Allow a survey without an existing equipment list and distinguish newly discovered equipment from imported rows.
- Model visit evidence and changes so a later visit does not rewrite the historical basis of an earlier report.

**Acceptance:** an engineer imports their sample schedule, fixes a validation issue, finds an asset on the web, and exports a round-trip CSV without losing identifiers or additional columns. Retrying an import must not silently duplicate equipment. Test identical tags in different locations and preserve unresolved ambiguity for review. Mobile asset lookup is checked in the next milestone.

## 5. Complete a manual capture-to-review workflow

Deliver a useful workflow before introducing AI:

- Scaffold `apps/mobile` with Expo / React Native and Expo Router, then connect it to the same Convex backend and authenticated firm data. Add a repository skill for the mobile code when the client exists.
- Select existing equipment or create a provisional asset. Capture an equipment photo, a nameplate photo, and a written observation.
- Retain visit, equipment association, capture time, media identity, and original file. Permit later reassignment and general site comments.
- Add native photo-library import and web upload. Preserve available metadata without assuming every file has trustworthy timestamps or GPS.
- Show item-level upload status and actionable retry errors. Make successful server acknowledgement distinct from local capture.
- Display evidence and notes together in the web review screen. Permit corrections and an explicit review action.

Use [Convex file storage](https://docs.convex.dev/file-storage/overview) with authorized registration of uploaded evidence. Handle retries, abandoned uploads, and files whose transfer succeeds but metadata registration fails.

**Acceptance:** a tester can prepare a visit, capture several assets, reopen the web workspace, and locate every photo and note under the intended asset. Duplicate upload requests do not create duplicate evidence records. Permission denial, upload failure, and unreadable photo input produce recoverable states.

## 6. Make field capture survive interruptions

Agree the offline contract first. A reasonable initial target is a visit downloaded while online, one engineer on one device, local photo/note capture, and uploads that resume when the app returns to the foreground with connectivity. Background completion and concurrent offline editing are separate capabilities.

- Persist media in durable app storage and metadata/queue state in a local database; [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) is one candidate. A temporary camera URI and an in-memory queue are insufficient.
- Use a stable client-generated item ID and idempotent backend registration. Tie the queue to the correct account and firm.
- Recover partial local saves and interrupted transfers. Keep local evidence until the server has acknowledged the complete record, according to the agreed retention policy.
- Distinguish Saving, Saved on Device, Uploading, Uploaded, and Failed. Define recoverable versus permanent failures and bounded retry behavior.
- Add voice recording and transcription input only after durable capture works; retain the original recording with its observation.
- Build the before-leaving checklist: expected assets without evidence, required captures missing, and pending/failed uploads. Separate physical capture coverage from AI readability and engineer review.

**Acceptance:** on a real target device, capture offline, terminate and reopen the app, reconnect, interrupt an upload, and reconnect again. Every saved item retains its association and uploads once logically. Test low storage, revoked permissions, expired authentication, repeated retries, and sign-out with unsynced evidence. The interface must not claim an item is safely saved when it is not.

Use an [Expo development build](https://docs.expo.dev/develop/development-builds/introduction/) for app-specific native behavior. A successful browser preview or mocked storage test does not establish device reliability.

**Gate:** do not run an unsupervised site pilot until capture survives the agreed interruption cases. If the offline scope must shrink, make the limitation visible and select pilot sites accordingly.

## 7. Add extraction and engineer-controlled reconciliation

- Create a versioned field schema for each initial equipment category, including units and unknown values.
- Process evidence asynchronously. Record queued/running/succeeded/failed states, attempt details, input evidence, model/version, and structured output.
- Extract visible tags and nameplate fields; transcribe audio. Never fill unreadable serial numbers or unsupported ratings with plausible guesses.
- Prefer an engineer-selected association. For unmatched photos, propose matches using tags and corroborating evidence; leave competing candidates unresolved.
- Keep original imported values, raw AI proposals, and accepted engineer edits separate. Prevent late jobs from overwriting newer human decisions.
- Present proposed values next to source photos. Implement accept/edit/reject and the PRD's reconciliation states. Only the engineer may confirm equipment missing.
- Make retrying processing safe, with bounded concurrency, usage tracking, and useful error recovery.

**Acceptance:** use a held-out, engineer-labeled set from more than one site, including glare, worn plates, multiple plates per machine, and identical models. Measure exact identifier accuracy, field corrections, wrong associations, unresolved items, and review time. Evaluate false confident results as well as extraction coverage. Engineer-confirmed values survive job retries and model changes.

**Gate:** retain AI only where capture plus review is faster than the manual workflow without weakening the checked result. Poor extraction should fall back to manual entry; it must not block the rest of the visit.

## 8. Produce both useful deliverables

- Generate the updated CSV equipment schedule from reviewed data while preserving required source columns and units.
- Choose DOCX or XLSX for the editable report table using the pilot firms' real examples. Do one format well first.
- Include every surveyed asset, with location, tag, type, reconciliation status, accepted observations, and photos. Put general comments separately.
- Include engineer-entered recommendations; do not autonomously author engineering conclusions.
- Decide whether photographs are embedded, packaged, or linked. Test access after export and avoid links that stop working before the recipient can use them.
- Record the export's data/review version. Clearly identify unresolved items and distinguish a draft from a completed visit.

**Acceptance:** open the files in the firm's actual spreadsheet/word-processing software. Compare every exported asset against the reviewed record, inspect photo layout, and verify long text, empty values, special characters, and leading-zero identifiers. Protect spreadsheet exports from treating user-entered text as executable formulas. The engineer can finish the deliverable without reconstructing photo associations or retyping the register.

**Gate:** ask the pilot firm's reviewer to accept a sample export before adding report themes, template builders, or other disciplines.

## 9. Run measured pilots and decide whether to sell

Run at least two real visits per pilot firm, including a repeat use after initial training. Agree the measurement method before the visits. Compare similar surveys and include onboarding, import, field time, review, export cleanup, and any support time; do not count transcription savings while ignoring extra capture work.

Suggested pilot scorecard:

| Measure              | Proposed decision criterion                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Evidence reliability | No lost saved evidence in agreed interruption tests or pilot visits; any loss pauses rollout for investigation                   |
| End-to-end labor     | At least 30% lower median labor through the two usable deliverables across the pilot sample; treat a small sample as preliminary |
| Trust and output     | The firm's reviewer accepts the checked record and draft table; unresolved evidence stays visible                                |
| Adoption             | Engineers complete a second visit with substantially less hands-on support                                                       |
| Willingness to pay   | At least two firms agree to a paid continuation at a stated price and scope                                                      |
| Economics            | The price covers measured AI, storage, hosting, payment costs, and a realistic support allowance                                 |

These thresholds are starting hypotheses. Set them with pilot partners before evaluating the results. Record failures and firm-to-firm differences instead of averaging away a poor fit.

Test a firm subscription with an included survey allowance or a per-project option. Manual invoicing and manually managed access can validate payment before implementing self-service billing. Track cost per completed survey and effective support hours per customer; a positive infrastructure margin alone does not establish a sustainable business.

**Commercial gate:** proceed to a limited paid release when firms repeat the workflow, accept the outputs, and pay enough to support it. If users value the exports but dislike field capture, investigate a narrower photo-to-reviewed-record service. If existing tools solve the job adequately or nobody commits to paying, stop expansion and reconsider the proposition.

## 10. Prepare a limited production release

- Configure a separate production Convex deployment and its Clerk issuer settings using the [Convex Clerk guide](https://docs.convex.dev/auth/clerk). Configure web/mobile release builds and verify redirects, device deep links, environment values, and account recovery.
- Add error reporting, processing/queue visibility, backup and restore procedures, retention/deletion behavior, and a support contact. Exercise recovery with representative data.
- Document what happens when a subscription ends, a member leaves, an upload remains pending, or a processing provider fails. Ensure customers can obtain their usable records and evidence.
- Publish clear product limits, pricing, data handling, and service terms appropriate to the launch. Complete the selected mobile distribution process before promising access.
- Extend the existing pull-request checks with a release smoke test covering sign-in, tenant boundaries, one capture, review, and both exports.

Use [convex-test](https://docs.convex.dev/testing/convex-test) for backend behavior, [Next.js testing guidance](https://nextjs.org/docs/app/guides/testing) for web checks, and [Expo testing guidance](https://docs.expo.dev/develop/unit-testing/) for mobile unit/component tests. Device capture and synchronization still need integration testing.

**Release acceptance:** someone outside the development team can sign in, prepare a visit, complete field capture under the stated connectivity conditions, review findings, and export both deliverables. Support can diagnose failures without editing customer records by hand. A tested rollback/recovery path exists.

Defer BIM/CMMS integrations, digital twins, other disciplines, concurrent offline editing, autonomous conclusions, and elaborate report customization until paying customers demonstrate the need. Ship the complete narrow survey workflow first.
