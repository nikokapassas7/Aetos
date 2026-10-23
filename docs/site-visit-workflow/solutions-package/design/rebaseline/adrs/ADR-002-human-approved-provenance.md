# ADR-002 — Human-approved, source-linked values

- **Status:** Accepted for design
- **Context:** Equipment values change and may have conflicting/stale sources; engineering conclusions need accountable review.
- **Decision:** Each accepted value revision carries source/revision/location, actor/time, reason, and human reviewer decision. AI/import/site evidence may propose but cannot silently promote a value.
- **Consequences:** Stronger auditability and trust; more deliberate review UX and data modeling. “Current” must be distinct from “latest file received.”
