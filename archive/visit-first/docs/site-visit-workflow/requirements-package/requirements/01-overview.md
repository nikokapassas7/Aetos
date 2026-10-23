# Aetos Flow — Site visit workflow

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

This enhancement spec defines the requirements, concise design direction, verification approach, and first build plan for Aetos Flow’s site-visit workflow. It turns the product’s intended survey journey into a reviewable plan; it does not describe capabilities that the current sample app already provides.

Engineering firms need to connect field observations to equipment records, reduce visits that require follow-up because evidence is missing, and shorten the time from a site visit to completed deliverables. The current repository is a web preview with sample projects and a backend health check, so the workflow described here must be built.

The workflow starts with a lead engineer preparing a visit in the web app, capturing evidence in the planned field app, then reviewing evidence and proposed information and completing the schedule and report in the web app. One lead engineer owns each visit. Evidence may be saved offline and uploaded later. **In Review** remains distinct from **Published**, and the engineer remains responsible for engineering decisions.

This package is for the product owner and whoever implements the feature. Detailed screen layouts and final platform/vendor choices remain for later design decisions; unresolved product details are called out rather than guessed.

## Goals

- **OBJ-SVW-01:** Reduce the time from the end of a site visit to completed deliverables.
- **OBJ-SVW-02:** Reduce visits that need follow-up because evidence was missing.
- **OBJ-SVW-03:** Keep evidence reliable and make equipment suggestions and final records reviewable and trustworthy.

## Scope

**In scope:**

- Preparing a mechanical equipment visit and bringing in existing equipment information.
- Capturing photos and notes in a future field app, including saving offline and uploading later.
- Checking evidence, its equipment/location association, source, and upload/review state.
- Reviewing and correcting system suggestions, completing the schedule and report, and separating review from publication.
- Firm workspace and member access needs, plus the security and operational prerequisites for customer data.

**Surfaces affected:**

- Current Next.js web app (`apps/web`) for preparation, evidence review, deliverables, and firm administration.
- Current Convex backend (`convex`) for shared records, business rules, and access checks.
- Planned field app and an as-yet-undecided evidence storage capability; neither exists in this repository today.

## Out of scope

- Detailed screen layouts and visual design — derived from these workflow requirements in design work.
- Building or publishing the feature as part of this document — handled after the requirements/design and build plan are reviewed.
- Visit contributors, other building disciplines, construction inspections, commissioning, or BIM/ERP integrations — outside the first workflow boundary.
- Committing to a phone platform, storage vendor, file formats, payment integration, or detailed offline recovery promise — these decisions remain open until evidence and pilot needs are reviewed.

