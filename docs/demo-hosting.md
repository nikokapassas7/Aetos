# Hosting the client demo

A separate, public-facing copy of Aetos Flow that holds **only synthetic data** (the fake "Northline Engineering" company). It never shares a database or sign-in setup with real work.

## The pieces

| Piece | Job | Plan |
| --- | --- | --- |
| Vercel | Serves the website | Hobby (free) to start; Pro (about $20/month) once clients use it, because the free plan is for non-commercial use |
| Convex | Demo backend and database (a **new, separate** project) | Free |
| Clerk | Sign-in (a **new, separate** application) | Free |

Without your own domain the site lives at `something.vercel.app`, and Clerk shows a small "Development mode" badge on the sign-in screen. A domain (about $10 to $20 a year) removes it.

## Demo logins

Four shared accounts, one per role. Create them in the Clerk dashboard (Users, Create user), with "sign-ups" turned off so nobody else can join:

| Login | Role | Synthetic person |
| --- | --- | --- |
| enterprise | Enterprise | Alex Morgan |
| segment lead | Segment Lead | Jordan Lee |
| lead engineer | Lead Engineer | Priya Shah |
| engineer | Engineer / Designer | Sam Okafor |

Give clients the emails and a shared password. Use throwaway demo addresses, never real staff emails.

## Environment settings

On the **demo Convex deployment** (Settings, Environment Variables):

- `CLERK_FRONTEND_API_URL`: the Frontend API URL of the demo Clerk app
- `AETOS_DEMO` = `1`
- `AETOS_DEMO_ACCOUNTS`: one line of JSON linking each Clerk user id (looks like `user_2abc...`) to a role:
  `{"enterprise":"user_...","segmentLead":"user_...","leadEngineer":"user_...","engineer":"user_..."}`
- `AETOS_DEMO_NIGHTLY_RESET` = `1` (optional; resets the demo every night at 06:00 UTC)

On **Vercel** (Project Settings, Environment Variables): `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`, `CLERK_FRONTEND_API_URL`.

## Reset the demo data

```bash
npx convex run demo:reset
```

(run against the demo deployment, using its deploy key). This wipes everything and loads the fake company again. Safety rails: it refuses to run unless `AETOS_DEMO=1` is set on that deployment, and refuses if any firm other than the synthetic one exists. The demo deployment also refuses to create new firms, so visitors cannot add their own company.

Visitors can edit data during a demo; the reset (manual or nightly) puts everything back.

## Checks before sharing a link

- Sign in as each of the four logins and confirm the role shown on the Team page.
- Confirm sign-up is closed and the Clerk app has only the four demo users.
- Search the demo for anything that is not clearly synthetic (the data is generated in `convex/demoSeed.ts` and `convex/lookupSeed.ts`).
