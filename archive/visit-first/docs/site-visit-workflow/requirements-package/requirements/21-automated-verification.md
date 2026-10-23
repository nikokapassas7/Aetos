# Automated verification

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

Run verification as capabilities are implemented; the current scaffold does not yet satisfy this feature.

1. Run `npm run check` from the repository root.
2. Add and run focused Convex tests for unauthenticated access, same-firm access, wrong-firm denial, inactive membership, and administrator/engineer permission boundaries.
3. Add and run tests for visit state transitions, import validation, evidence metadata, retry-safe uploads, and suggestion decision recording.
4. Run browser automation for the complete web preparation → review → In Review → Published journey, including empty/loading/error states and a failed upload or processing case.
5. When the field app exists, run device tests for offline save, app restart, interrupted upload, retry, and server acknowledgment state.

**Expected:** the repository check passes; backend tests prove firm isolation and safe state changes; browser checks demonstrate the agreed web flow and relevant failures; later field tests demonstrate no false upload status or silent loss. Do not claim the feature is verified until these checks exist and pass.
