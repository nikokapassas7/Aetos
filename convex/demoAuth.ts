/**
 * Hosted sales demo sign-in: no passwords, no sign-up.
 *
 * A visitor picks one of four synthetic people and this mutation signs a
 * short-lived token for that person with the deployment's own key
 * (ctx.auth.signJwt). auth.config.ts trusts those tokens only when the
 * deployment has AETOS_DEMO=1, so the same code on any other deployment
 * refuses here and its tokens are never accepted.
 */
import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { DEMO_PEOPLE, type DemoRoleKey } from "./demoSeed";

/** Must match applicationID of the demo provider in auth.config.ts. */
export const DEMO_TOKEN_AUDIENCE = "aetos-flow-demo";
const TOKEN_SECONDS = 60 * 60;

export const DEMO_PROFILE_KEYS = [
  "enterprise",
  "segmentLead",
  "leadEngineer",
  "engineer",
] as const satisfies readonly DemoRoleKey[];

export const signIn = mutation({
  args: {
    profile: v.union(
      v.literal("enterprise"),
      v.literal("segmentLead"),
      v.literal("leadEngineer"),
      v.literal("engineer"),
    ),
  },
  returns: v.object({ token: v.string(), expiresAt: v.number() }),
  handler: async (ctx, { profile }) => {
    if (process.env.AETOS_DEMO !== "1")
      throw new Error("DEMO_SIGN_IN_DISABLED");
    const person = DEMO_PEOPLE.find((p) => p.key === profile);
    if (!person) throw new Error("DEMO_PROFILE_UNKNOWN");
    const token = await ctx.auth.signJwt({
      claims: {
        aud: DEMO_TOKEN_AUDIENCE,
        sub: person.subject,
        name: person.name,
        email: person.email,
      },
      expiresInSeconds: TOKEN_SECONDS,
    });
    return { token, expiresAt: Date.now() + TOKEN_SECONDS * 1000 };
  },
});
