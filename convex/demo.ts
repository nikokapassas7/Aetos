/**
 * Hosted demo: wipe the deployment and load the synthetic demo company.
 *
 * Only runs on a deployment whose environment has AETOS_DEMO=1, and only
 * when every firm in it is the synthetic demo firm, so it can never wipe a
 * deployment holding real work. Run it with:
 *
 *   npx convex run --prod demo:reset
 *
 * Demo logins are mapped to the synthetic people through the environment
 * variable AETOS_DEMO_ACCOUNTS, a JSON object of sign-in user ids, e.g.
 * {"enterprise":"user_...","segmentLead":"user_...","leadEngineer":"user_...","engineer":"user_..."}.
 */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { TableNames } from "./_generated/dataModel";
import { internalAction, internalMutation } from "./_generated/server";
import {
  DEMO_FIRM_NAME,
  DEMO_PEOPLE,
  type DemoPerson,
  type DemoRoleKey,
  seedDemo,
} from "./demoSeed";
import schema from "./schema";

const ROLE_KEYS: DemoRoleKey[] = [
  "enterprise",
  "segmentLead",
  "leadEngineer",
  "engineer",
];
const BATCH = 500;

/** Synthetic people with demo logins swapped in from AETOS_DEMO_ACCOUNTS. */
export function demoPeople(accountsJson: string | undefined): DemoPerson[] {
  let accounts: Partial<Record<DemoRoleKey, unknown>> = {};
  if (accountsJson) {
    try {
      accounts = JSON.parse(accountsJson) as typeof accounts;
    } catch {
      throw new Error("AETOS_DEMO_ACCOUNTS is not valid JSON.");
    }
  }
  return DEMO_PEOPLE.map((person) => {
    const id = ROLE_KEYS.includes(person.key as DemoRoleKey)
      ? accounts[person.key as DemoRoleKey]
      : undefined;
    return typeof id === "string" && id.trim()
      ? { ...person, subject: id.trim() }
      : { ...person };
  });
}

function assertDemoDeployment() {
  if (process.env.AETOS_DEMO !== "1")
    throw new Error(
      "Refusing to reset: this deployment is not a demo (set AETOS_DEMO=1 only on the demo deployment).",
    );
}

/** Delete up to BATCH documents. Returns true when more remain. */
export const wipeBatch = internalMutation({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => {
    assertDemoDeployment();
    const firms = await ctx.db.query("firms").take(50);
    if (firms.some((firm) => firm.name !== DEMO_FIRM_NAME))
      throw new Error(
        "Refusing to reset: this deployment holds a firm that is not the synthetic demo firm.",
      );
    let budget = BATCH;
    for (const table of Object.keys(schema.tables) as TableNames[]) {
      const docs = await ctx.db.query(table).take(budget);
      for (const doc of docs) await ctx.db.delete(doc._id);
      budget -= docs.length;
      if (budget <= 0) return true;
    }
    const files = await ctx.db.system.query("_storage").take(budget);
    for (const file of files) await ctx.storage.delete(file._id);
    return files.length === budget;
  },
});

export const seed = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    assertDemoDeployment();
    if ((await ctx.db.query("firms").take(1)).length > 0)
      throw new Error("Demo seed expects an empty deployment.");
    await seedDemo(ctx, demoPeople(process.env.AETOS_DEMO_ACCOUNTS));
    return null;
  },
});

/** Wipe everything and load the synthetic demo company. */
export const reset = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    assertDemoDeployment();
    for (let round = 0; round < 1000; round++)
      if (!(await ctx.runMutation(internal.demo.wipeBatch, {}))) break;
    await ctx.runMutation(internal.demo.seed, {});
    return null;
  },
});

/** Nightly reset, only when AETOS_DEMO_NIGHTLY_RESET=1 on a demo deployment. */
export const nightlyReset = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    if (
      process.env.AETOS_DEMO !== "1" ||
      process.env.AETOS_DEMO_NIGHTLY_RESET !== "1"
    )
      return null;
    await ctx.runAction(internal.demo.reset, {});
    return null;
  },
});
