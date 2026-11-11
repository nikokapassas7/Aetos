/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

const MAPPING = [
  { field: "equipmentTag", column: "Tag" },
  { field: "equipmentType", column: "Type" },
  { field: "room", column: "Room" },
  { field: "system", column: "System" },
];

const SCHEDULE = [
  "Tag,Type,Room,System,Notes",
  "FCU-01,Fan coil unit,Office 101,Cooling,Above ceiling",
  "FCU-01,Fan coil unit,Office 102,Cooling,Same tag in another room",
  "P-01,Chilled water pump,Plant Room,Chilled water,Lead pump",
].join("\n");

async function fixture() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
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
      ["engineer", "engineer"],
      ["peer", "engineer"],
    ] as const) {
      await ctx.db.insert("memberships", {
        firmId,
        subject,
        role,
        status: "active",
        createdAt: 1,
      });
    }
    await ctx.db.insert("memberships", {
      firmId: otherFirmId,
      subject: "foreign",
      role: "owner",
      status: "active",
      createdAt: 1,
    });
    const projectId = await ctx.db.insert("projects", {
      firmId,
      name: "Synthetic Project",
      siteName: "Synthetic Site",
      createdBy: "engineer",
      createdAt: 1,
    });
    const otherProjectId = await ctx.db.insert("projects", {
      firmId,
      name: "Second Synthetic Project",
      siteName: "Second Site",
      createdBy: "engineer",
      createdAt: 1,
    });
    // Enterprise members edit only projects they are on (2026-11-11).
    for (const project of await ctx.db.query("projects").collect())
      for (const subject of ["owner", "admin"])
        await ctx.db.insert("projectMembers", {
          firmId: project.firmId,
          projectId: project._id,
          subject,
          active: true,
          addedBy: "owner",
          addedAt: 1,
        });
    return { firmId, otherFirmId, projectId, otherProjectId };
  });
  return {
    t,
    ...ids,
    owner: t.withIdentity({ subject: "owner" }),
    engineer: t.withIdentity({ subject: "engineer" }),
    peer: t.withIdentity({ subject: "peer" }),
    foreign: t.withIdentity({ subject: "foreign" }),
  };
}

function commitArgs(
  scope: { firmId: string; projectId: string },
  overrides: Record<string, unknown> = {},
) {
  return {
    ...scope,
    csv: SCHEDULE,
    fileName: "synthetic-schedule.csv",
    fileSize: SCHEDULE.length,
    mapping: MAPPING,
    resolutions: [],
    idempotencyKey: "import-1",
    ...overrides,
  } as never;
}

async function projectEquipment(
  t: Awaited<ReturnType<typeof fixture>>["t"],
  projectId: string,
) {
  return t.run((ctx) =>
    ctx.db
      .query("projectEquipment")
      .filter((q) => q.eq(q.field("projectId"), projectId))
      .collect(),
  );
}

test("preview classifies rows before anything is written", async () => {
  const { t, engineer, firmId, projectId } = await fixture();
  const preview = await engineer.query(api.projectImport.preview, {
    firmId,
    projectId,
    csv: SCHEDULE,
    mapping: MAPPING,
  });
  expect(preview).toMatchObject({
    valid: true,
    headers: ["Tag", "Type", "Room", "System", "Notes"],
    unmappedColumns: ["Notes"],
    counts: { new: 3, ambiguous: 0, invalid: 0 },
  });
  expect(preview.rows[1]).toMatchObject({
    rowNumber: 3,
    kind: "new",
    fields: { equipmentTag: "FCU-01", room: "Office 102" },
    sourceValues: [
      "FCU-01",
      "Fan coil unit",
      "Office 102",
      "Cooling",
      "Same tag in another room",
    ],
  });
  expect(await projectEquipment(t, projectId)).toHaveLength(0);
});

test("commit keeps raw rows, importer and file metadata, and repeated tags in different rooms stay separate", async () => {
  const { t, engineer, firmId, projectId } = await fixture();
  const result = await engineer.mutation(
    api.projectImport.commit,
    commitArgs({ firmId, projectId }),
  );
  expect(result).toMatchObject({
    status: "complete",
    replayed: false,
    counts: { created: 3, linked: 0, unresolved: 0, failed: 0 },
  });
  const equipment = await projectEquipment(t, projectId);
  expect(equipment.map((item) => item.room).sort()).toEqual([
    "Office 101",
    "Office 102",
    "Plant Room",
  ]);
  const detail = await engineer.query(api.projectImport.getImport, {
    firmId,
    projectId,
    importId: result.importId,
  });
  expect(detail).toMatchObject({
    fileName: "synthetic-schedule.csv",
    fileSize: SCHEDULE.length,
    importedBy: "engineer",
    headers: ["Tag", "Type", "Room", "System", "Notes"],
  });
  expect(detail.rows[0]).toMatchObject({
    rowNumber: 2,
    outcome: "created",
    sourceValues: [
      "FCU-01",
      "Fan coil unit",
      "Office 101",
      "Cooling",
      "Above ceiling",
    ],
  });
  const lineage = await engineer.query(api.projectImport.equipmentLineage, {
    firmId,
    projectId,
    equipmentId: detail.rows[0].equipment!._id,
  });
  expect(lineage.importRows).toMatchObject([
    { fileName: "synthetic-schedule.csv", rowNumber: 2, outcome: "created" },
  ]);
  const events = await t.run((ctx) =>
    ctx.db.query("projectEquipmentEvents").collect(),
  );
  expect(events).toHaveLength(3);
  expect(events.every((event) => event.importRowId)).toBe(true);
});

test("repeating a commit with the same key is idempotent and a re-import recognises earlier rows", async () => {
  const { t, engineer, firmId, projectId } = await fixture();
  const first = await engineer.mutation(
    api.projectImport.commit,
    commitArgs({ firmId, projectId }),
  );
  const replay = await engineer.mutation(
    api.projectImport.commit,
    commitArgs({ firmId, projectId }),
  );
  expect(replay).toMatchObject({ importId: first.importId, replayed: true });
  const again = await engineer.mutation(
    api.projectImport.commit,
    commitArgs({ firmId, projectId }, { idempotencyKey: "import-2" }),
  );
  expect(again.counts).toMatchObject({ created: 0, alreadyImported: 3 });
  expect(await projectEquipment(t, projectId)).toHaveLength(3);
});

test("an existing tag is ambiguous and is never merged without an explicit choice", async () => {
  const { t, engineer, firmId, projectId } = await fixture();
  const { equipmentId } = await engineer.mutation(api.projectRegister.create, {
    firmId,
    projectId,
    equipmentTag: "P-01",
    equipmentType: "Pump",
    room: "Basement",
  });
  const preview = await engineer.query(api.projectImport.preview, {
    firmId,
    projectId,
    csv: SCHEDULE,
    mapping: MAPPING,
  });
  expect(preview.rows[2]).toMatchObject({
    kind: "ambiguous",
    candidates: [expect.objectContaining({ _id: equipmentId })],
  });

  const result = await engineer.mutation(
    api.projectImport.commit,
    commitArgs({ firmId, projectId }),
  );
  expect(result).toMatchObject({
    status: "needs_attention",
    counts: { created: 2, unresolved: 1 },
  });
  expect(await projectEquipment(t, projectId)).toHaveLength(3);

  const detail = await engineer.query(api.projectImport.getImport, {
    firmId,
    projectId,
    importId: result.importId,
  });
  const unresolved = detail.rows.find((row) => row.outcome === "unresolved")!;
  const resolved = await engineer.mutation(api.projectImport.resolveRow, {
    firmId,
    projectId,
    rowId: unresolved._id,
    action: "link",
    equipmentId,
  });
  expect(resolved).toMatchObject({
    status: "complete",
    counts: { linked: 1 },
  });
  await expect(
    engineer.mutation(api.projectImport.resolveRow, {
      firmId,
      projectId,
      rowId: unresolved._id,
      action: "create",
    }),
  ).rejects.toThrow("ROW_ALREADY_RESOLVED");
  expect(await projectEquipment(t, projectId)).toHaveLength(3);
});

test("explicit resolutions at commit create, link or skip ambiguous rows", async () => {
  const { t, engineer, firmId, projectId, otherProjectId } = await fixture();
  const { equipmentId } = await engineer.mutation(api.projectRegister.create, {
    firmId,
    projectId,
    equipmentTag: "FCU-01",
    equipmentType: "Fan coil unit",
    room: "Office 101",
  });
  const foreignRecord = await engineer.mutation(api.projectRegister.create, {
    firmId,
    projectId: otherProjectId,
    equipmentTag: "FCU-01",
    equipmentType: "Fan coil unit",
  });
  await expect(
    engineer.mutation(
      api.projectImport.commit,
      commitArgs(
        { firmId, projectId },
        {
          resolutions: [
            {
              rowNumber: 2,
              action: "link",
              equipmentId: foreignRecord.equipmentId,
            },
          ],
        },
      ),
    ),
  ).rejects.toThrow("INVALID_RESOLUTION");

  const result = await engineer.mutation(
    api.projectImport.commit,
    commitArgs(
      { firmId, projectId },
      {
        resolutions: [
          { rowNumber: 2, action: "link", equipmentId },
          { rowNumber: 3, action: "create" },
          { rowNumber: 4, action: "skip" },
        ],
      },
    ),
  );
  expect(result.counts).toMatchObject({
    linked: 1,
    created: 1,
    skipped: 1,
    unresolved: 0,
  });
  expect(await projectEquipment(t, projectId)).toHaveLength(2);
});

test("a deterministic source ID links later imports without matching on tag", async () => {
  const { t, engineer, firmId, projectId } = await fixture();
  const mapping = [...MAPPING, { field: "sourceKey", column: "Asset ID" }];
  const first =
    "Asset ID,Tag,Type,Room,System\nA-100,AHU-1,Air handler,Roof,Air";
  const revised =
    "Asset ID,Tag,Type,Room,System\nA-100,AHU-1R,Air handler,Roof,Supply air";
  await engineer.mutation(
    api.projectImport.commit,
    commitArgs({ firmId, projectId }, { csv: first, mapping }),
  );
  const preview = await engineer.query(api.projectImport.preview, {
    firmId,
    projectId,
    csv: revised,
    mapping,
  });
  expect(preview.rows[0]).toMatchObject({
    kind: "match",
    differences: ["equipmentTag", "system"],
  });
  const result = await engineer.mutation(
    api.projectImport.commit,
    commitArgs(
      { firmId, projectId },
      { csv: revised, mapping, idempotencyKey: "import-2" },
    ),
  );
  expect(result.counts).toMatchObject({ linked: 1, created: 0 });
  const equipment = await projectEquipment(t, projectId);
  expect(equipment).toHaveLength(1);
  expect(equipment[0]).toMatchObject({ equipmentTag: "AHU-1", system: "Air" });
});

test("malformed files are rejected whole and bad rows are reported without blocking good rows", async () => {
  const { t, engineer, firmId, projectId } = await fixture();
  await expect(
    engineer.mutation(
      api.projectImport.commit,
      commitArgs({ firmId, projectId }, { csv: 'Tag,Type\n"AHU-1,Air' }),
    ),
  ).rejects.toThrow("IMPORT_VALIDATION_FAILED");
  const noTypeMapping = await engineer.query(api.projectImport.preview, {
    firmId,
    projectId,
    csv: SCHEDULE,
    mapping: [{ field: "equipmentTag", column: "Tag" }],
  });
  expect(noTypeMapping.valid).toBe(false);

  const partial = [
    "Tag,Type,Room,System,Notes",
    "AHU-1,Air handler,Roof,Air,",
    "AHU-2,,Roof,Air,missing type",
    "AHU-1,Air handler,Roof,Air,duplicate of row 2",
  ].join("\n");
  const result = await engineer.mutation(
    api.projectImport.commit,
    commitArgs({ firmId, projectId }, { csv: partial }),
  );
  expect(result).toMatchObject({
    status: "needs_attention",
    counts: { created: 1, failed: 2 },
  });
  const detail = await engineer.query(api.projectImport.getImport, {
    firmId,
    projectId,
    importId: result.importId,
  });
  expect(detail.rows[1]).toMatchObject({
    outcome: "failed",
    errors: ["Needs an equipment type or description."],
  });
  expect(detail.rows[2].errors[0]).toContain("row 2");

  // Retry with the corrected file: the successful row is recognised, not duplicated.
  const corrected = [
    "Tag,Type,Room,System,Notes",
    "AHU-1,Air handler,Roof,Air,",
    "AHU-2,Air handler,Roof,Air,missing type",
  ].join("\n");
  const retry = await engineer.mutation(
    api.projectImport.commit,
    commitArgs(
      { firmId, projectId },
      { csv: corrected, idempotencyKey: "import-retry" },
    ),
  );
  expect(retry).toMatchObject({
    status: "complete",
    counts: { alreadyImported: 1, created: 1, failed: 0 },
  });
  expect(await projectEquipment(t, projectId)).toHaveLength(2);
});

test("import is limited to people who can edit the project", async () => {
  const { peer, foreign, owner, firmId, otherFirmId, projectId } =
    await fixture();
  await expect(
    peer.mutation(api.projectImport.commit, commitArgs({ firmId, projectId })),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    foreign.mutation(
      api.projectImport.commit,
      commitArgs({ firmId: otherFirmId, projectId }),
    ),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    peer.query(api.projectImport.preview, {
      firmId,
      projectId,
      csv: SCHEDULE,
      mapping: MAPPING,
    }),
  ).rejects.toThrow("FORBIDDEN");
  const result = await owner.mutation(
    api.projectImport.commit,
    commitArgs({ firmId, projectId }),
  );
  expect(result.counts.created).toBe(3);
});

test("rows from another project's import do not count as already imported", async () => {
  const { t, engineer, firmId, projectId, otherProjectId } = await fixture();
  await engineer.mutation(
    api.projectImport.commit,
    commitArgs({ firmId, projectId }),
  );
  const result = await engineer.mutation(
    api.projectImport.commit,
    commitArgs({ firmId, projectId: otherProjectId }),
  );
  expect(result.counts).toMatchObject({ created: 3, alreadyImported: 0 });
  expect(await projectEquipment(t, otherProjectId)).toHaveLength(3);
});

test("visit equipment links to a project record without changing visit data or deliverable snapshots", async () => {
  const { t, engineer, peer, firmId, projectId, otherProjectId } =
    await fixture();
  const { visitId, visitEquipmentId } = await t.run(async (ctx) => {
    const visitId = await ctx.db.insert("siteVisits", {
      firmId,
      projectId,
      title: "Synthetic survey",
      leadSubject: "engineer",
      equipmentListState: "imported",
      createdAt: 1,
    });
    const visitEquipmentId = await ctx.db.insert("equipment", {
      firmId,
      visitId,
      sourceRowNumber: 2,
      sourceHeaders: ["Tag", "Location"],
      sourceValues: ["P-01", "Plant Room"],
      equipmentTag: "P-01",
      location: "Plant Room",
      createdAt: 1,
    });
    return { visitId, visitEquipmentId };
  });
  await engineer.mutation(api.deliverables.createDraft, {
    firmId,
    visitId,
    expectedRevision: 0,
    idempotencyKey: "draft-1",
  });
  const before = await t.run(async (ctx) => ({
    row: await ctx.db.get(visitEquipmentId),
    packages: await ctx.db.query("deliverablePackages").collect(),
  }));

  const imported = await engineer.mutation(
    api.projectImport.commit,
    commitArgs({ firmId, projectId }),
  );
  const detail = await engineer.query(api.projectImport.getImport, {
    firmId,
    projectId,
    importId: imported.importId,
  });
  const pump = detail.rows[2].equipment!;

  const bridge = await engineer.query(api.projectImport.listVisitEquipment, {
    firmId,
    projectId,
  });
  expect(bridge[0].rows[0]).toMatchObject({
    visitEquipmentId,
    candidates: [expect.objectContaining({ _id: pump._id })],
  });

  expect(bridge[0].rows[0].linked).toBeUndefined();
  const otherRecord = await engineer.mutation(api.projectRegister.create, {
    firmId,
    projectId: otherProjectId,
    equipmentType: "Pump",
  });
  await expect(
    engineer.mutation(api.projectImport.linkVisitEquipment, {
      firmId,
      projectId,
      visitEquipmentId,
      equipmentId: otherRecord.equipmentId,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    peer.mutation(api.projectImport.linkVisitEquipment, {
      firmId,
      projectId,
      visitEquipmentId,
      equipmentId: pump._id,
    }),
  ).rejects.toThrow("FORBIDDEN");

  const link = await engineer.mutation(api.projectImport.linkVisitEquipment, {
    firmId,
    projectId,
    visitEquipmentId,
    equipmentId: pump._id,
  });
  expect(link.alreadyLinked).toBe(false);
  const repeat = await engineer.mutation(api.projectImport.linkVisitEquipment, {
    firmId,
    projectId,
    visitEquipmentId,
    equipmentId: pump._id,
  });
  expect(repeat).toMatchObject({ linkId: link.linkId, alreadyLinked: true });
  await expect(
    engineer.mutation(api.projectImport.linkVisitEquipment, {
      firmId,
      projectId,
      visitEquipmentId,
      equipmentId: detail.rows[0].equipment!._id,
    }),
  ).rejects.toThrow("VISIT_EQUIPMENT_ALREADY_LINKED");

  const after = await t.run(async (ctx) => ({
    row: await ctx.db.get(visitEquipmentId),
    packages: await ctx.db.query("deliverablePackages").collect(),
  }));
  expect(after).toEqual(before);
  const lineage = await engineer.query(api.projectImport.equipmentLineage, {
    firmId,
    projectId,
    equipmentId: pump._id,
  });
  expect(lineage.visitRows).toMatchObject([
    { visitTitle: "Synthetic survey", sourceRowNumber: 2, rowAvailable: true },
  ]);
});
