# Product rollout plan: from sample screen to a dependable survey app

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [product-direction.md](product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

This plan describes the path from the current visual preview to a high-quality app that an engineering firm can use for real surveys. It is ordered to establish trust and usable value early. It does not mean the listed features are already implemented.

The founder-confirmed baseline workflow is recorded in [baseline-site-visit-workflow.md](baseline-site-visit-workflow.md). Use that document for the Draft → In progress → Processing → Ready for review → In review → Published lifecycle and the evidence, review, and publication rules.

## Where the app is today

The repository currently contains a web-only dashboard preview, sample project and visit information, brand styling, and a Convex health check. It does not yet have customer sign-in, firm membership, saved projects, equipment records, survey capture, review, exports, or billing. The dashboard is a useful design starting point, not a working survey workspace.

The planned product has two clients:

- **Web app:** company workspace, projects and visit preparation, equipment import, review, and deliverables.
- **Mobile app:** field visit, equipment lookup, photos and notes, capture coverage, and upload status.

Both clients will use the same Convex data and permission rules. Work should use fictional or redacted information until sign-in, firm boundaries, and evidence access are verified.

## Recommended release sequence

### 0. Confirm the pilot workflow

Before building the full workflow, talk with engineers and firm owners about recent surveys. Use an actual redacted equipment list, a few representative photos, and a report example. Agree on the first equipment types, expected visit size, report output, and one supported mobile platform.

**Ready to proceed when:** a pilot firm can provide sample materials, name the engineer who will try the product, and describe what a useful first export looks like.

### 1. Sign-in, company workspace, and access

Give each person an individual account and each firm a private workspace. A signed-in person can create or join their firm, see the right firm name, update their own profile, and sign out. The app must reject signed-out access and prevent one firm from reading or changing another firm's information.

Decide how the first pilot user signs in and how other people are invited. The technical direction in the repository is Convex Auth, but it is not installed or configured yet.

**Ready to proceed when:** sign-in, account recovery, firm creation or joining, and firm-isolation checks work in the browser and automated tests.

### 2. Three practical roles and team settings

Start with a small, understandable role set:

- **Admin:** manages firm settings and membership, creates and manages projects, assigns people, and can access firm records. An admin role does not make someone the technical reviewer of a survey.
- **Lead engineer:** owns the survey work for assigned projects or visits, prepares visits, coordinates assigned contributors, reviews evidence and proposed updates, and completes deliverables.
- **Contributor:** sees assigned work, records permitted survey information, and adds evidence and notes. Contributors do not manage the firm, grant roles, or approve engineering conclusions.

Every protected action must be checked by Convex based on the signed-in user, firm membership, role, and assignment. Hiding a button in the browser is not security. Keep an audit trail for membership changes and important review decisions. The first release can use these roles without a configurable workflow engine.

**Ready to proceed when:** an admin can invite or deactivate a member and assign a role; each role sees its appropriate work; unauthorized backend requests fail; role changes and removal take effect reliably.

### 3. A real web workspace: project setup and shared preparation

Replace the dashboard's sample records with saved firm data. An admin creates a project, assigns one lead engineer and multiple contributors, and the assigned team prepares and formats preliminary information in a shared project space. Implement draft project/visit creation, assignment, and basic visit preparation before finalizing equipment fields. Import an equipment spreadsheet through preview and validation once representative pilot files establish the mapping rules. Preserve original values and source columns.

Include useful empty, loading, saved, and error states. Support editing and archiving with clear confirmation where an action could hide or remove work. Keep a project and visit history rather than overwriting prior survey records.

**Ready to proceed when:** a signed-in pilot firm can create a project, assign a lead and contributors, prepare preliminary details, reopen the project, and see the saved team and draft state. Equipment import follows when sample files are agreed.

### 4. A useful field app with reliable evidence capture

Build the mobile client after the web workflow and account model are stable. An assigned contributor or lead starts the site visit, creates or selects room/group context, takes photos, links them to a group and optionally an equipment item, and records written or verbal notes. Evidence uploads as the visit happens when connectivity permits. Show honest capture states such as saved on device, uploading, uploaded, and failed. Automatic grouping or tag-reading suggestions may assist, but must remain correctable and distinguishable from accepted information.

Agree on the offline promise before coding it. A sensible first target is a visit prepared while online, local capture that survives the app closing, and uploads that can resume when connectivity returns. Keep unsent evidence on the device until the server confirms it has received the complete record. Make upload retries safe so they do not duplicate evidence.

**Ready to proceed when:** testers on the selected real devices can capture without a connection, close and reopen the app, reconnect, and verify every photo and note appears once under the intended visit and equipment. Permission and upload failures must have understandable recovery steps.

### 5. Web review, dependable exports, and engineer publication

After field capture is closed, consolidate evidence into a spreadsheet-like working register. Show AI groupings, transcriptions, extracted tags, assumptions, confidence/uncertainty, and source evidence. Let the team correct the working register on platform and export a draft Excel file; define a reviewed import path for off-platform corrections. The lead engineer reviews the final record, returns it for changes or explicitly approves it. Approval creates a versioned, immutable published copy with approver, date, evidence, and decisions for audit. A later correction creates a new revision rather than changing a published copy.

The data model and review interface should work before AI suggestions are introduced. Add AI only after the manual review path is useful. Do not allow an admin or AI to silently make technical conclusions on the engineer's behalf. Keep visit status separate from upload and AI-processing states.

**Ready to proceed when:** the assigned team can close capture, recover failed uploads, review and edit the consolidated register, exchange a draft Excel file, and have the lead publish a version that can be viewed/exported later with its complete history intact.

### 6. Add AI as an assistant, with engineer approval

After manual capture, review, and export work reliably, add extraction and matching for the agreed equipment types. AI can suggest tags, manufacturer/model details, transcription, and possible equipment matches. Every suggestion should show its supporting evidence, status, and a useful confidence indication. Low-confidence and unmatched items go to a review queue.

AI suggestions remain proposals. A lead engineer accepts, edits, or rejects each material change. Store the original evidence, original imported value, AI proposal, engineer decision, and correction separately so the firm can trace what happened.

**Ready to proceed when:** an engineer can verify suggestions against the original evidence, correct mistakes, and generate outputs containing only accepted changes. Measure correction rates on real, redacted examples before expanding categories.

### 7. Pilot hardening and release operations

Run supervised visits with a small number of firms. Track completion time, evidence upload failures, unmatched items, review corrections, export rework, and engineer confidence. Fix the most common blockers before adding broad integrations or complex configuration.

Prepare support and recovery basics: clear errors, account recovery, data export, retention and deletion rules, backup/recovery expectations, monitoring, deployment separation, and a way to report an issue. Confirm privacy and security requirements for photos and customer site data before real pilot use.

**Ready for a paid pilot when:** the firm boundary and evidence permissions pass automated checks; the agreed mobile capture scope survives interruption testing; the end-to-end survey and both outputs have been exercised with pilot data; and owners know how to support and recover the service.

### 8. Billing and expansion

Add subscription setup only after firms repeatedly complete surveys and the buyer, pricing unit, and support needs are understood. Add configurable approvals, multiple concurrent contributors, report templates, integrations, more disciplines, or broader automation only when pilot evidence shows a concrete need.

## How the roles map to the first usable release

| Capability | Admin | Lead engineer | Contributor |
| --- | --- | --- | --- |
| Manage firm profile and membership | Yes | No | No |
| Assign firm roles | Yes | No | No |
| See all firm projects | Yes, for administration | Only if assigned or explicitly granted | Only if assigned |
| Create and archive projects | Yes | Create or edit assigned work as agreed | No |
| Assign the visit lead | Yes | Yes, within authorized work | No |
| Prepare equipment and visits | Yes | Yes | View assigned visit; contribute field information |
| Capture photos and notes | If also assigned to the visit | Yes | Yes, on assigned work |
| Review and accept technical findings | Not by admin role alone | Yes, as the assigned lead | No |
| Generate/export deliverables | Yes, where firm policy allows | Yes | No by default |

These are recommended starting permissions, not yet a record of implemented controls. The server must enforce them. A person may hold one firm role at a time in the first release; assignments determine access to individual work. If real pilot teams need someone to act as both administrator and reviewer, handle that as an explicit assignment or role decision instead of silently broadening every admin's technical authority.

## Database shape to support the plan

The data model should be introduced with customer authentication and authorization, not as unprotected public data. The intended core records are:

- **Users and profiles:** authentication identity plus editable display name and preferences. Keep authentication credentials under the auth system.
- **Firms:** company/workspace ownership and settings.
- **Memberships:** firm, user, role, active/invited state, and timestamps. This is the source of firm-level authority.
- **Projects:** firm, site/client details, status, creator, and history.
- **Project or visit assignments:** which members can work on a project or visit, and their responsibility. Access should be derived through these records.
- **Visits:** project, lead engineer, status, schedule, and lifecycle history.
- **Equipment and imports:** stable equipment identity, visit/project context, original imported values, source row/columns, and reviewed values.
- **Evidence and observations:** visit and optional equipment association, author, capture time, upload/processing/review states, file identity, and source attribution.
- **Suggestions and decisions:** original evidence reference, proposed values, model/process metadata, and the engineer's accept/edit/reject decision.
- **Exports and audit events:** generated deliverables, who created them, and important administrative or review actions.

Use firm and project indexes for bounded lookups. Every backend function that reads or changes protected records must first establish identity and membership, then check role and assignment. File upload, file retrieval, and exports need the same checks. Do not trust a firm ID, user ID, role, or storage ID supplied by the browser. The exact Convex tables and indexes should be added alongside the first authenticated feature and tested with at least two firms, a removed member, and each role.

## Keep the first release focused

Build in this order: sign-in and firm safety, roles and team access, saved project/visit setup, equipment import, durable field capture, manual review and exports, then AI suggestions. This proves the whole customer job in small steps while avoiding expensive automation on top of untested workflow.

Do not start with a workflow engine. A few explicit visit statuses, a lead assignment, and an audit trail are enough for the first release. Add multi-stage approvals only after firms demonstrate who must hand work to whom and why.

## Your part in the decisions

You do not need to choose database technology or write technical requirements. The useful product decisions are:

1. Which sign-in method feels right for the first pilot: email sign-in link, or email and password?
2. Which phone platform should the first field trial support: iPhone, Android, or both?
3. Can you provide a redacted equipment list, room naming example, representative photos/notes, and sample report from your former firm, with permission to use them for design and testing?
4. Should contributors edit shared preparation fields and each other's draft organization, or only add their own material?
5. Who may start/end capture and reopen a visit after it closes?
6. How should an engineer bring edits from a downloaded Excel file back into the platform?
7. Should firms support a backup/delegated approving engineer in the first release, or is the assigned lead enough?

The current product docs already recommend interviews and a narrow pilot. These answers should be confirmed through the first engineering interviews; they are not reasons to delay documenting the plan or building isolated foundation work.

## Related project documents

- [Build guide](build-guide.md): implementation sequence and verification gates.
- [MVP 1 PRD](mvp1-prd.md): intended survey workflow and detailed requirements.
- [Product overview](product-overview.md): product summary and user journey.
- [Post-MVP backlog](post-mvp-backlog.md): ideas to revisit after pilot evidence.
