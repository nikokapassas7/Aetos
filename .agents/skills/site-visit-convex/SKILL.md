---
name: site-visit-convex
description: Use when changing Convex schema, queries, mutations, actions, file storage, AI processing, authentication, or firm access rules.
---

# Site Visit Convex work

1. Follow the current official Convex documentation and generated API types. Run codegen after changing functions or schema.
2. Define argument and return validators. Keep queries bounded and use indexes for firm, project, visit, and status lookups.
3. When adding Convex Auth, define firm membership and ownership with stable `Id<"users">` references from `getAuthUserId(ctx)`. Authenticate on the server and check firm membership and resource ownership in **every** customer-data function. Do not rely on client filtering. Use internal functions for processing steps that users must not invoke directly.
4. Keep source media, capture metadata, raw extraction output, accepted values, and reviewer identity distinct. Make retries idempotent using stable client capture IDs.
5. Use actions for external AI/network calls. Store provenance and errors so a failed job can be retried without silently changing accepted records.
6. Treat a `storage.getUrl()` URL as a bearer URL. For private media that requires an access check on each request, serve it through an authenticated HTTP action. Apply the same access model to exports.
7. Test at least two firms and a foreign resource ID before shipping a customer-data function.

