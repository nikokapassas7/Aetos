# Site Visit architecture

This document records agreed architecture decisions and their status. It describes the intended design, not necessarily implemented behavior. Check the code and deployment configuration before claiming a decision is implemented.

## Current foundation

- `apps/web` is the current Next.js App Router client.
- `convex` is the shared TypeScript backend and intended home for shared data and business rules.
- The field app is a later milestone; the repository is currently web-only.
- Clerk is selected for development sign-in, and its development issuer and Convex token integration are active. Convex verifies Clerk-issued tokens; firm membership and role checks are enforced in Convex. Firm owners/administrators can use engineering workflow features across their firm; engineers can access only visits they lead. Production identity settings remain undecided. Do not expose real customer survey data or evidence until production identity and firm access are reviewed and verified.

## Accepted decisions

### ADR-001: Run AI photo review through Convex and a hosted vision API

**Status:** Accepted direction; implementation pending.

**Decision**

- Implement AI orchestration in TypeScript in Convex, using a Convex action for external model calls.
- Start with Gemini Flash as the candidate hosted vision model, using a server-side Gemini API key stored in Convex environment configuration.
- Keep the provider call behind a small internal interface so another compatible vision provider can be evaluated or substituted without changing review and persistence logic.
- Persist AI suggestions and their provenance through Convex mutations. Connect each suggestion to its original photo/evidence and retain the model/provider, prompt or extraction schema version, and processing status needed to understand and reproduce the review.
- Present suggestions for human review. An engineer explicitly accepts or rejects each proposed change; the model must not silently change engineering records or confirm missing equipment.

**Rationale**

This avoids operating model-serving infrastructure while keeping workflow orchestration, persistence, and review history in the existing backend. It is a lean starting point for this repository, not a claim that TypeScript itself reduces backend complexity or that Gemini is already proven most accurate for mechanical site photos.

**Validation and follow-up**

- Evaluate representative, appropriately redacted equipment and nameplate photos for transcription accuracy, uncertainty handling, latency, and cost before treating Gemini as the production provider.
- Keep raw evidence and source attribution alongside extracted values and engineer decisions.
- Track provider and model changes as explicit versions in processing records.
- Confirm provider data handling and retention requirements before sending customer evidence.

## Not decided here

- Exact AI extraction fields, JSON schema, confidence thresholds, and retry policy.
- Whether to use Gemini Flash, another hosted model, or a model cascade after evaluation.
- Evidence storage and upload implementation details.
- Customer identity, firm membership, and permissions; these must be implemented before customer data access.
