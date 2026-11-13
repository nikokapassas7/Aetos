/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { afterEach, expect, test } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

const accounts = {
  enterprise: "user_demo_enterprise",
  segmentLead: "user_demo_segment",
  leadEngineer: "user_demo_lead",
  engineer: "user_demo_engineer",
};

afterEach(() => {
  delete process.env.AETOS_DEMO;
  delete process.env.AETOS_DEMO_ACCOUNTS;
  delete process.env.AETOS_DEMO_NIGHTLY_RESET;
});

test("reset refuses to run on a deployment that is not the demo", async () => {
  const t = convexTest(schema, modules);
  await expect(t.action(internal.demo.reset, {})).rejects.toThrow(/not a demo/);
});

test("reset refuses to wipe a deployment holding a real firm", async () => {
  const t = convexTest(schema, modules);
  await t
    .withIdentity({ subject: "real-owner" })
    .mutation(api.firms.createWorkspace, { name: "Real Firm" });
  process.env.AETOS_DEMO = "1";
  await expect(t.action(internal.demo.reset, {})).rejects.toThrow(
    /not the synthetic demo firm/,
  );
  const firms = await t.run((ctx) => ctx.db.query("firms").collect());
  expect(firms).toHaveLength(1);
});

test("reset loads the synthetic company with demo logins, and resets edits", async () => {
  process.env.AETOS_DEMO = "1";
  process.env.AETOS_DEMO_ACCOUNTS = JSON.stringify(accounts);
  const t = convexTest(schema, modules);
  await t.action(internal.demo.reset, {});

  const lead = t.withIdentity({ subject: accounts.leadEngineer });
  const workspace = await lead.query(api.firms.getMyWorkspace, {});
  expect(workspace).toMatchObject({
    name: "Northline Engineering (synthetic)",
    role: "lead_engineer",
  });
  for (const [key, role] of [
    ["enterprise", "owner"],
    ["segmentLead", "segment_lead"],
    ["engineer", "engineer"],
  ] as const)
    expect(
      await t
        .withIdentity({ subject: accounts[key] })
        .query(api.firms.getMyWorkspace, {}),
    ).toMatchObject({ role });

  const countAll = () =>
    t.run(async (ctx) => ({
      projects: (await ctx.db.query("projects").collect()).length,
      changes: (await ctx.db.query("projectChangeProposals").collect()).length,
      deliverables: (await ctx.db.query("projectDeliverables").collect())
        .length,
    }));
  const first = await countAll();
  expect(first.projects).toBe(2);
  expect(first.changes).toBeGreaterThanOrEqual(3);
  expect(first.deliverables).toBeGreaterThan(0);

  // A visitor adds a project; the next reset puts the demo back.
  await t
    .withIdentity({ subject: accounts.enterprise })
    .mutation(api.preparation.createProject, {
      firmId: workspace!.firmId,
      name: "Visitor project",
      siteName: "Somewhere",
    });
  expect((await countAll()).projects).toBe(3);
  await t.action(internal.demo.reset, {});
  expect(await countAll()).toEqual(first);
});

test("nightly reset does nothing unless switched on", async () => {
  process.env.AETOS_DEMO = "1";
  const t = convexTest(schema, modules);
  await t.action(internal.demo.nightlyReset, {});
  expect(await t.run((ctx) => ctx.db.query("firms").collect())).toHaveLength(0);
  process.env.AETOS_DEMO_NIGHTLY_RESET = "1";
  await t.action(internal.demo.nightlyReset, {});
  expect(await t.run((ctx) => ctx.db.query("firms").collect())).toHaveLength(1);
});

test("the demo deployment does not let visitors create new firms", async () => {
  process.env.AETOS_DEMO = "1";
  const t = convexTest(schema, modules);
  await expect(
    t
      .withIdentity({ subject: "stranger" })
      .mutation(api.firms.createWorkspace, { name: "Stranger Firm" }),
  ).rejects.toThrow(/DEMO_NO_NEW_FIRMS/);
});
