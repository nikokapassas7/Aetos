/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

async function fixture() {
  const t = convexTest(schema, modules);
  const { firmId, otherFirmId, otherProjectId } = await t.run(async (ctx) => {
    const firmId = await ctx.db.insert("firms", {
      name: "Synthetic Engineering",
      ownerSubject: "owner",
      createdAt: 1,
    });
    const otherFirmId = await ctx.db.insert("firms", {
      name: "Other Synthetic Firm",
      ownerSubject: "other-owner",
      createdAt: 1,
    });
    for (const [subject, role] of [
      ["owner", "owner"],
      ["admin", "admin"],
      ["engineer", "engineer"],
    ] as const)
      await ctx.db.insert("memberships", {
        firmId,
        subject,
        role,
        status: "active",
        createdAt: 1,
      });
    await ctx.db.insert("memberships", {
      firmId: otherFirmId,
      subject: "other-owner",
      role: "owner",
      status: "active",
      createdAt: 1,
    });
    const otherProjectId = await ctx.db.insert("projects", {
      firmId: otherFirmId,
      name: "Foreign Project",
      siteName: "Foreign Site",
      createdBy: "other-owner",
      createdAt: 1,
    });
    return { firmId, otherFirmId, otherProjectId };
  });
  const seeded = await t.mutation(internal.lookupSeed.seedSyntheticProject, {
    firmId,
  });
  const owner = t.withIdentity({ subject: "owner" });
  const search = (
    args: Omit<
      Parameters<typeof owner.query<typeof api.projectLookup.search>>[1],
      "firmId" | "projectId"
    > = {},
  ) =>
    owner.query(api.projectLookup.search, {
      firmId,
      projectId: seeded.projectId,
      ...args,
    });
  return {
    t,
    firmId,
    otherFirmId,
    otherProjectId,
    projectId: seeded.projectId,
    seeded,
    owner,
    search,
  };
}

const rowsOf = (result: { groups: { rows: unknown[] }[] }) =>
  result.groups.flatMap((group) => group.rows) as Array<{
    equipmentTag?: string;
    duplicateTag: boolean;
    hasProposal: boolean;
    needsSourceCheck: boolean;
    hasGaps: boolean;
    model?: { value?: unknown };
    keyValues: Array<{
      label: string;
      state: string;
      value?: unknown;
      unit?: string;
      source?: { revision?: string; newerRevision: boolean };
      proposal?: { value: unknown; hasSource: boolean };
    }>;
  }>;

test("seed is idempotent and groups by room with unassigned last", async () => {
  const { t, firmId, seeded, search } = await fixture();
  expect(seeded.created).toBe(true);
  const again = await t.mutation(internal.lookupSeed.seedSyntheticProject, {
    firmId,
  });
  expect(again).toMatchObject({ created: false, projectId: seeded.projectId });

  const result = await search({ limit: 200 });
  expect(result.totalRecords).toBe(seeded.records);
  expect(result.totalMatches).toBe(seeded.records);
  expect(result.groups.map((group) => group.label)).toEqual([
    "Data Hall A",
    "Data Hall B",
    "Mechanical Plant Room",
    "Unassigned room",
  ]);
  const hallA = result.groups[0];
  expect(hallA.rows.map((row) => row.equipmentTag).slice(0, 3)).toEqual([
    "CRAH-A-01",
    "CRAH-A-02",
    "CRAH-A-03",
  ]);
});

test("groups by system and keeps records without a system visible", async () => {
  const { search } = await fixture();
  const result = await search({ groupBy: "system", limit: 200 });
  expect(result.groups.map((group) => group.label)).toEqual([
    "Chilled water",
    "Condenser water",
    "CRAH cooling",
    "Ventilation",
    "Unassigned system",
  ]);
  expect(result.groups.at(-1)?.rows).toHaveLength(1);
});

test("current value shows its source revision; superseded value is not current", async () => {
  const { search } = await fixture();
  const [row] = rowsOf(await search({ text: "crah-a-01" }));
  expect(row.model?.value).toBe("SynthAir CW-110");
  expect(row.keyValues.map((item) => item.label)).toEqual([
    "Cooling capacity",
    "Airflow",
    "Electrical",
    "FLA / MCA",
  ]);
  expect(row.keyValues[0]).toMatchObject({
    state: "current",
    value: 110,
    unit: "kW",
    source: { revision: "Rev C", newerRevision: false },
  });
  expect(row.keyValues[0].proposal).toBeUndefined();
});

test("a proposal is shown beside the current value, never instead of it", async () => {
  const { t, owner, firmId, projectId, search } = await fixture();
  const [before] = rowsOf(await search({ text: "CRAH-B-02" }));
  const { equipmentId, sourceId } = await t.run(async (ctx) => {
    const equipment = (await ctx.db.query("projectEquipment").collect()).find(
      (row) => row.equipmentTag === "CRAH-B-02",
    )!;
    const source = (await ctx.db.query("projectSources").collect()).find(
      (row) => row.revision === "Rev C",
    )!;
    return { equipmentId: equipment._id, sourceId: source._id };
  });
  expect(before.hasProposal).toBe(false);
  await owner.mutation(api.projectChanges.propose, {
    firmId,
    projectId,
    equipmentId,
    kind: "specification",
    field: "cooling capacity",
    value: 120,
    valueType: "number",
    unit: "kW",
    sourceId,
    reason: "Uprated unit",
    idempotencyKey: "b02",
  });
  const [row] = rowsOf(await search({ text: "CRAH-B-02" }));
  expect(row.keyValues[0]).toMatchObject({
    state: "current",
    value: 110,
    proposal: { value: 120, hasSource: true },
  });
  expect(row.hasProposal).toBe(true);
  const proposed = rowsOf(await search({ state: "proposed", limit: 200 }));
  expect(proposed.map((item) => item.equipmentTag)).toEqual(["CRAH-B-02"]);
});

test("a newer source revision or no source makes a value need a re-check", async () => {
  const { search } = await fixture();
  const rows = rowsOf(
    await search({ state: "needs_source_check", limit: 200 }),
  );
  expect(rows.map((item) => item.equipmentTag).sort()).toEqual([
    "CH-1",
    "CH-2",
    "CH-3",
    "EF-3",
  ]);
  const ch1 = rows.find((item) => item.equipmentTag === "CH-1")!;
  expect(ch1.keyValues[0]).toMatchObject({
    state: "needs_source_check",
    value: 1200,
    source: { revision: "Rev 1", newerRevision: true },
  });
  expect(ch1.needsSourceCheck).toBe(true);
  const ef3 = rows.find((item) => item.equipmentTag === "EF-3")!;
  const airflow = ef3.keyValues.find((item) => item.label === "Airflow")!;
  expect(airflow.state).toBe("needs_source_check");
  expect(airflow.source).toBeUndefined();
});

test("no value and duplicate tags stay distinct", async () => {
  const { search } = await fixture();
  const [ef4] = rowsOf(await search({ text: "EF-4" }));
  expect(ef4.keyValues.every((item) => item.state === "no_value")).toBe(true);
  expect(ef4.hasGaps).toBe(true);
  const [cwp] = rowsOf(await search({ text: "CWP-1" }));
  expect(cwp.keyValues.find((item) => item.label === "Electrical")?.state).toBe(
    "no_value",
  );
  const duplicates = rowsOf(await search({ text: "CRAH-B-04" }));
  expect(duplicates).toHaveLength(2);
  expect(duplicates.every((item) => item.duplicateTag)).toBe(true);
});

test("search covers type, model, room, system and approved value text", async () => {
  const { search } = await fixture();
  expect((await search({ text: "chiller" })).totalMatches).toBe(3);
  expect((await search({ text: "R-1234ze" })).totalMatches).toBe(3);
  expect((await search({ text: "SynthFlow E-100" })).totalMatches).toBe(3);
  expect((await search({ text: "hall crah-b" })).totalMatches).toBe(8);
  expect((await search({ text: "condenser" })).totalMatches).toBe(6);
  const none = await search({ text: "no-such-tag" });
  expect(none.totalMatches).toBe(0);
  expect(none.groups).toEqual([]);
  expect(none.totalRecords).toBeGreaterThan(0);
});

test("facet filters, unassigned filter and pagination are bounded", async () => {
  const { search } = await fixture();
  const filtered = await search({
    room: "Mechanical Plant Room",
    system: "Chilled water",
  });
  expect(filtered.totalMatches).toBe(7);
  const unassigned = await search({ room: "__unassigned__" });
  expect(rowsOf(unassigned)).toHaveLength(1);
  const gaps = rowsOf(await search({ state: "gaps", limit: 200 }));
  expect(gaps.map((item) => item.equipmentTag)).toEqual(
    expect.arrayContaining(["AHU-2", "EF-4", "CWP-1", undefined]),
  );
  const page = await search({ limit: 10 });
  expect(page.shown).toBe(10);
  expect(page.hasMore).toBe(true);
  expect(rowsOf(page)).toHaveLength(10);
  const capped = await search({ limit: 10_000 });
  expect(capped.shown).toBeLessThanOrEqual(200);
  expect(page.facets.rooms).toEqual([
    "Data Hall A",
    "Data Hall B",
    "Mechanical Plant Room",
  ]);
  expect(page.facets.unassigned.room).toBe(true);
});

test("lookup is project-scoped and permission-checked", async () => {
  const { t, firmId, otherFirmId, otherProjectId, projectId } = await fixture();
  const admin = t.withIdentity({ subject: "admin" });
  await expect(
    admin.query(api.projectLookup.search, { firmId, projectId }),
  ).resolves.toMatchObject({ totalMatches: expect.any(Number) });
  // Engineers only see projects they created or are on.
  await expect(
    t
      .withIdentity({ subject: "engineer" })
      .query(api.projectLookup.search, { firmId, projectId }),
  ).rejects.toThrow("FORBIDDEN");
  const foreign = t.withIdentity({ subject: "other-owner" });
  await expect(
    foreign.query(api.projectLookup.search, { firmId, projectId }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    foreign.query(api.projectLookup.search, {
      firmId: otherFirmId,
      projectId,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    t
      .withIdentity({ subject: "owner" })
      .query(api.projectLookup.search, { firmId, projectId: otherProjectId }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    t.query(api.projectLookup.search, { firmId, projectId }),
  ).rejects.toThrow("UNAUTHENTICATED");
});
