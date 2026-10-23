> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [product-direction.md](product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

**This would be a subscription app for mechanical engineering firms that turns site photographs and observations into an updated equipment register and a draft site-visit report.**

The pitch is: **“Capture the equipment once. Keep every photo and observation connected. Produce your survey deliverables faster.”**

The main product would be a web application for preparation, review, reporting and firm administration, accompanied by a React Native mobile app focused on engineers working on-site.

| Platform | Responsibilities |
| --- | --- |
| **Web application** | Manage the firm, users and projects; import equipment lists; prepare visits; review extracted information and discrepancies; approve changes; generate and export deliverables; manage subscriptions. |
| **React Native field app** | Open prepared visits; find or add equipment; take and upload photographs; record voice and written notes; associate evidence with equipment and locations; check coverage; show capture and upload status. |
| **Shared backend** | Provide the same accounts and project data to both clients; store evidence; run AI extraction and transcription; maintain review history; generate exports. |

Expo / React Native is the selected direction for the later field app. The initial iOS and Android release scope remains to be decided. The current development scaffold is web-only; the field app remains part of the planned product.

The paying customer is the engineering firm. The daily users are engineers and assessors surveying existing buildings before renovations, equipment replacements or condition assessments. I would initially focus on firms doing this work regularly.

The app would work like this:

| Step | What the engineer does | What the app provides |
| --- | --- | --- |
| **Prepare a survey** | Creates a project and imports an existing equipment list, or starts a new inventory. | An organized list of equipment to inspect. |
| **Walk the building** | Selects an asset, photographs its nameplate and condition, and records notes. | Photos and observations attached to the correct equipment and location. |
| **Check coverage** | Reviews the visit before leaving. | A checklist of equipment not visited, missing evidence and incomplete uploads. |
| **Review findings** | Checks extracted details and differences against the original list. | Proposed manufacturer, model, serial and other fields beside their source photos. |
| **Export deliverables** | Approves the reviewed record. | An updated equipment spreadsheet and an editable report table with observations and photographs. |

For example, an engineer encounters a rooftop unit that has been replaced since the last survey. They photograph it and record its condition. The app reads the nameplate, shows how it differs from the existing record, and carries the engineer’s accepted changes into both deliverables.

**AI would handle transcription and propose updates. The engineer would make the engineering decisions.** The app should still be useful when a plate is unreadable or a match is uncertain.

As a commercial product, I would organize it around five main areas:

- **Firm workspace:** company account, individual user accounts and access to projects.
- **Projects and visits:** buildings, locations, equipment lists and survey history.
- **Mobile capture:** quick equipment selection, photos, notes and clear upload status.
- **Review workspace:** original information, proposed changes and evidence together.
- **Deliverables:** equipment exports and a consistent, editable report format.

Your first sellable version can let one engineer own each visit. It should still support company ownership of the records and basic team access. Detailed approval routing and simultaneous editing can come later.

The initial scope should stay narrow: a few mechanical equipment categories, straightforward spreadsheet import, dependable capture, evidence review and two useful outputs. Report customization, integrations and other engineering disciplines can follow demonstrated demand. Offline capture needs an early decision based on actual sites. The recommended field-app design saves captured evidence and its equipment association locally, then uploads it when connectivity is available, with distinct saved-on-device and uploaded states. The exact offline and synchronization scope must be specified; choosing React Native alone does not provide that reliability.

**The commercial value is less administrative time per survey, clearer records and faster delivery to clients.** Your differentiation needs to show up in the complete workflow—especially how quickly an engineer can review the evidence and use the exported files.

I would test a **firm subscription with a survey allowance**, with a per-project option for occasional users. Pricing should follow measured savings and willingness to pay.

A clear product description for a website would be:

> **Mechanical site surveys, from capture to deliverable.**\
> Organize equipment photos and observations as you walk the building. Extract nameplate information, review changes against existing records, and export an updated equipment register and draft report—all with the supporting evidence attached.

