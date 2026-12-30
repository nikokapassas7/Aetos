# Hosting the client demo

A separate, public-facing copy of Aetos Flow that holds **only synthetic data** (the fake "Northline Engineering" company). It never shares a database or sign-in setup with real work.

## The pieces

| Piece | Job | Plan |
| --- | --- | --- |
| Vercel | Serves the website | Hobby (free) to start; Pro (about $20/month) once clients use it, because the free plan is for non-commercial use |
| Convex | Demo backend and database (a **separate** project, `aetos-demo`) | Free |

The demo does **not** use Clerk. Visitors land on a picker ("Explore Aetos Flow") and choose one of four synthetic people. There are no usernames, passwords, codes or sign-ups. The demo backend signs a one-hour token for the chosen person with its own key (`convex/demoAuth.ts`, `ctx.auth.signJwt`), and `convex/auth.config.ts` trusts those tokens only on a deployment with `AETOS_DEMO=1`. On any other deployment the sign-in mutation refuses and its tokens are not accepted.

## Demo people

| Picker card | Role | Synthetic login subject |
| --- | --- | --- |
| Alex Morgan | Enterprise | preview-owner |
| Jordan Lee | Segment Lead | preview-admin |
| Priya Shah | Lead Engineer | preview-lead |
| Sam Okafor | Engineer / Designer | preview-reviewer |

They are the people `convex/demoSeed.ts` creates. A visitor can switch person from the avatar menu at any time.

## Environment settings

On the **demo Convex deployment** (Settings, Environment Variables):

- `AETOS_DEMO` = `1`
- `AETOS_DEMO_NIGHTLY_RESET` = `1` (resets the demo every night at 06:00 UTC)
- `CLERK_FRONTEND_API_URL`: keep it set (any value). Convex refuses to deploy when a variable read by `auth.config.ts` is missing; the demo never uses it.
- `AETOS_DEMO_ACCOUNTS`: can be removed (only the old Clerk-based demo used it).

On **Vercel** (Project Settings, Environment Variables, Production):

- `AETOS_DEMO_SITE` = `1` (builds the picker instead of Clerk sign-in; Clerk is never loaded)
- `NEXT_PUBLIC_CONVEX_URL` and `CONVEX_DEPLOY_KEY` for the demo Convex deployment
- The old Clerk variables can be deleted.

No secret keys are needed for sign-in, so none can leak.

## Abuse protection

- Only the four synthetic people can be chosen; nobody can create an account or a new firm (`DEMO_NO_NEW_FIRMS`).
- Inviting people is switched off, so the demo never sends email.
- Reset (nightly or manual) wipes every change and uploaded file.

## Reset the demo data

```bash
npx convex run demo:reset
```

(run against the demo deployment, using its deploy key). This wipes everything and loads the fake company again. Safety rails: it refuses to run unless `AETOS_DEMO=1` is set on that deployment, and refuses if any firm other than the synthetic one exists. The demo deployment also refuses to create new firms, so visitors cannot add their own company.

Visitors can edit data during a demo; the reset (manual or nightly) puts everything back.

## Checks before sharing a link

- Pick each of the four people and confirm the role shown on the Team page.
- Search the demo for anything that is not clearly synthetic (the data is generated in `convex/demoSeed.ts` and `convex/lookupSeed.ts`).
