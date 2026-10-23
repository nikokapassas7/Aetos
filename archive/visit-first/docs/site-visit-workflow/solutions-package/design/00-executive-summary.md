# Design package — Executive summary

This is the technical design for Aetos Flow's `site-visit-workflow`, based on requirements version `0.1.0-req.1` and the confirmed architecture baseline. It describes the web workflow and shared backend needed to move beyond today's sample dashboard.

The design extends the existing Next.js app and Convex backend. Convex will enforce customer identity, firm permissions, and shared workflow rules. The field app remains a later milestone and will use the same backend. The project documents point to Convex file storage as the initial direction; the design recommends evaluating that first, while keeping the provider decision open until file limits, offline transfer, authorization, and data lifecycle are confirmed.

The first real-data implementation is gated on customer sign-in and server-side firm access checks. Real evidence and an external pilot also require privacy, retention, offline recovery, hosting, and operational decisions. The current dashboard data is sample content and must not be presented as real workflow data.

## Goals

- Reduce time from site visit completion to final schedule and report.
- Reduce visits needing follow-up because evidence was missing.
- Keep evidence, suggestions, and engineer decisions attributable and reviewable.

## Scope

**In scope:** web visit preparation; existing equipment information intake; evidence review and association; suggestion review; schedule/report completion and publication; firm workspace and membership design; Convex shared-data and access design.

**Surfaces:** Next.js web workspace, Convex backend, future evidence-storage capability, and the later field-client boundary.

**Out of scope:** building the field app now; engineering decisions made autonomously by AI; other building disciplines; construction inspection/commissioning; BIM/ERP integration; choosing a payment platform; committing to a file vendor or production host without the open-decision checks.

## Main design decisions

- Keep a single shared Convex backend as the authority for cross-client data and business rules.
- Keep user-visible evidence states separate: saved locally, queued, server-uploaded, processed, and reviewed.
- Treat suggestions as provisional until the engineer acts; preserve source evidence and change history.
- Keep **In Review** separate from **Published** and never silently replace a published deliverable.
- Carry unresolved vendor, identity, privacy, and operations choices as explicit gates.
