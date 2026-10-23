# Design review 2 — Security posture

**Verdict: PASS WITH OBSERVATIONS**

Design preserves firm/project authorization in Convex, treats file access separately, denies unspecified permissions, and keeps AI/human decision boundary explicit. It gates customer data on production identity, recovery, permission, and policy review.

**Observations:** map current owner/admin/engineer roles concretely; specify project membership and removal semantics; verify authorization for every source file/export and storage ID; confirm production Clerk recovery and data retention. No security audit has been performed, so no production readiness is implied.
