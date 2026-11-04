/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import {
  fixture,
  scope,
  verifiedSource,
  type Fixture,
} from "./project-fixture";

// A visit led by the engineer with one uploaded and one still-pending photo.
async function visit(f: Fixture) {
  return f.t.run(async (ctx) => {
    const visitId = await ctx.db.insert("siteVisits", {
      firmId: f.firmId,
      projectId: f.projectId,
      title: "Synthetic walk-down",
      leadSubject: "engineer",
      equipmentListState: "awaiting_import",
      createdAt: 1,
    });
    const base = {
      firmId: f.firmId,
      visitId,
      uploadedBy: "engineer",
      contentType: "image/jpeg",
      size: 10,
      associationHistory: [],
      createdAt: 1,
    };
    const photo = await ctx.db.insert("evidence", {
      ...base,
      clientUploadId: "a",
      sourceName: "crac-nameplate.jpg",
      status: "uploaded",
    });
    const pending = await ctx.db.insert("evidence", {
      ...base,
      clientUploadId: "b",
      sourceName: "uploading.jpg",
      status: "pending",
    });
    return { visitId, photo, pending };
  });
}
type Visit = Awaited<ReturnType<typeof visit>>;

const record = (
  f: Fixture,
  v: Visit,
  extra: Record<string, unknown> = {},
  key = "k1",
) =>
  f.engineer.mutation(api.siteReconciliation.record, {
    firmId: f.firmId,
    visitId: v.visitId,
    projectEquipmentId: f.equipmentId,
    kind: "register",
    field: "room",
    observation: "observed",
    observedValue: "Data Hall 2",
    valueType: "text",
    note: "Unit is in hall 2, not hall 1",
    evidenceIds: [v.photo],
    idempotencyKey: key,
    ...extra,
  } as never);

test("an observed difference becomes a proposal and changes nothing until approved", async () => {
  const f = await fixture();
  const v = await visit(f);
  const id = await record(f, v);
  // Replay is idempotent.
  expect(await record(f, v)).toBe(id);

  const before = await f.engineer.query(api.siteReconciliation.forVisit, {
    firmId: f.firmId,
    visitId: v.visitId,
  });
  expect(before.discrepancies[0]).toMatchObject({
    status: "open",
    equipmentLabel: "CRAC-1",
    snapshot: {
      projectValue: "Data Hall 1",
      evidenceNames: ["crac-nameplate.jpg"],
    },
  });

  const proposalId = await f.engineer.mutation(api.siteReconciliation.propose, {
    firmId: f.firmId,
    visitId: v.visitId,
    discrepancyId: id,
  });
  // The record is untouched while the proposal waits.
  const equipment = await f.t.run((ctx) => ctx.db.get(f.equipmentId));
  expect(equipment?.room).toBe("Data Hall 1");
  const queue = await f.checker.query(api.projectChanges.queue, scope(f));
  const item = queue.proposals.find((p) => p._id === proposalId)!;
  expect(item).toMatchObject({
    origin: "visit",
    status: "pending",
    value: "Data Hall 2",
  });
  expect(item.reason).toContain("Synthetic walk-down");
  expect(item.source?.title).toBe("Site visit: Synthetic walk-down");

  // Proposing twice does not make a second proposal.
  expect(
    await f.engineer.mutation(api.siteReconciliation.propose, {
      firmId: f.firmId,
      visitId: v.visitId,
      discrepancyId: id,
    }),
  ).toBe(proposalId);

  // Only a named reviewer decides; the visit snapshot stays as written.
  await f.checker.mutation(api.projectChanges.decide, {
    ...scope(f),
    proposalId,
    action: "approve",
    reason: "Confirmed by photo",
  });
  const after = await f.engineer.query(api.siteReconciliation.forVisit, {
    firmId: f.firmId,
    visitId: v.visitId,
  });
  expect(after.discrepancies[0]).toMatchObject({
    status: "proposed",
    proposalStatus: "approved",
    snapshot: { projectValue: "Data Hall 1" },
    projectValueNow: "Data Hall 2",
    projectMoved: true,
  });
});

test("not observed stays a note, never a missing finding", async () => {
  const f = await fixture();
  const v = await visit(f);
  const id = await record(f, v, {
    observation: "not_observed",
    observedValue: undefined,
    valueType: undefined,
    note: "Could not get into the cage",
  });
  const data = await f.engineer.query(api.siteReconciliation.forVisit, {
    firmId: f.firmId,
    visitId: v.visitId,
  });
  expect(data.notice).toContain("not a finding that the equipment is missing");
  expect(data.discrepancies[0].status).toBe("noted");
  await expect(
    f.engineer.mutation(api.siteReconciliation.propose, {
      firmId: f.firmId,
      visitId: v.visitId,
      discrepancyId: id,
    }),
  ).rejects.toThrow("NOT_OPEN");
  await expect(
    record(f, v, { observedValue: "x", observation: "not_observed" }, "k2"),
  ).rejects.toThrow("INVALID_VALUE_TYPE");
});

test("unknown locations stay unresolved until matched; pending uploads can't back an observation", async () => {
  const f = await fixture();
  const v = await visit(f);
  await expect(
    record(f, v, { evidenceIds: [v.pending] }, "k3"),
  ).rejects.toThrow("EVIDENCE_NOT_UPLOADED");
  await expect(
    record(f, v, { projectEquipmentId: undefined }, "k4"),
  ).rejects.toThrow("LOCATION_OR_EQUIPMENT_REQUIRED");
  const id = await record(
    f,
    v,
    { projectEquipmentId: undefined, locationLabel: "Plant room, east wall" },
    "k5",
  );
  await expect(
    f.engineer.mutation(api.siteReconciliation.propose, {
      firmId: f.firmId,
      visitId: v.visitId,
      discrepancyId: id,
    }),
  ).rejects.toThrow("NOT_OPEN");
  await f.engineer.mutation(api.siteReconciliation.resolveEquipment, {
    firmId: f.firmId,
    visitId: v.visitId,
    discrepancyId: id,
    projectEquipmentId: f.equipmentId,
  });
  const data = await f.engineer.query(api.siteReconciliation.forVisit, {
    firmId: f.firmId,
    visitId: v.visitId,
  });
  expect(data.discrepancies[0]).toMatchObject({
    status: "open",
    snapshot: { projectValue: "Data Hall 1" },
  });
  await f.engineer.mutation(api.siteReconciliation.dismiss, {
    firmId: f.firmId,
    visitId: v.visitId,
    discrepancyId: id,
    reason: "Mistaken reading",
  });
});

test("only the visit's lead (or an admin) works on it, and only with this project's equipment", async () => {
  const f = await fixture();
  const v = await visit(f);
  const other = await f.t.run(async (ctx) => {
    const projectId = await ctx.db.insert("projects", {
      firmId: f.firmId,
      name: "Other",
      siteName: "Other",
      createdBy: "owner",
      createdAt: 1,
    });
    return ctx.db.insert("projectEquipment", {
      firmId: f.firmId,
      projectId,
      equipmentTag: "X",
      createdBy: "owner",
      createdAt: 1,
      updatedAt: 1,
    });
  });
  await expect(
    f.peer.query(api.siteReconciliation.forVisit, {
      firmId: f.firmId,
      visitId: v.visitId,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    record(f, v, { projectEquipmentId: other }, "k6"),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.engineer.mutation(api.siteReconciliation.setTargets, {
      firmId: f.firmId,
      visitId: v.visitId,
      equipmentIds: [other],
    }),
  ).rejects.toThrow("FORBIDDEN");
  await f.engineer.mutation(api.siteReconciliation.setTargets, {
    firmId: f.firmId,
    visitId: v.visitId,
    equipmentIds: [f.equipmentId],
  });
  expect(
    (
      await f.admin.query(api.siteReconciliation.forVisit, {
        firmId: f.firmId,
        visitId: v.visitId,
      })
    ).targets,
  ).toEqual([f.equipmentId]);

  // Evidence can point at project equipment, in its own project only.
  await f.engineer.mutation(api.evidence.setAssociation, {
    firmId: f.firmId,
    evidenceId: v.photo,
    projectEquipmentId: f.equipmentId,
  });
  await expect(
    f.engineer.mutation(api.evidence.setAssociation, {
      firmId: f.firmId,
      evidenceId: v.photo,
      projectEquipmentId: other,
    }),
  ).rejects.toThrow("EQUIPMENT_NOT_FOUND");
  const row = await f.t.run((ctx) => ctx.db.get(v.photo));
  expect(row?.associationHistory).toHaveLength(1);
  expect(row?.associationHistory[0].projectEquipmentId).toBe(f.equipmentId);
});

test("a visit list with linked rows can't be re-imported (BUG-002)", async () => {
  const f = await fixture();
  const v = await visit(f);
  const csv = "Tag,Description\nCRAC-1,Unit\n";
  const call = () =>
    f.engineer.mutation(api.preparation.importEquipmentCsv, {
      firmId: f.firmId,
      visitId: v.visitId,
      csv,
      tagColumn: "Tag",
      descriptionColumn: "Description",
    });
  await call(); // not linked yet: allowed
  await f.t.run(async (ctx) => {
    const row = await ctx.db
      .query("equipment")
      .withIndex("by_visit", (q) => q.eq("visitId", v.visitId))
      .first();
    await ctx.db.insert("projectEquipmentVisitLinks", {
      firmId: f.firmId,
      projectId: f.projectId,
      equipmentId: f.equipmentId,
      visitId: v.visitId,
      visitEquipmentId: row!._id,
      linkedBy: "engineer",
      linkedAt: 1,
    });
  });
  await expect(call()).rejects.toThrow("VISIT_ROWS_LINKED");
});
