/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import {
  fixture,
  scope,
  verifiedSource,
  type Fixture,
} from "./project-fixture";

async function proposeCapacity(
  f: Fixture,
  value: number,
  sourceId: Awaited<ReturnType<typeof verifiedSource>>,
  key: string,
  who: "engineer" | "admin" = "engineer",
) {
  return f[who].mutation(api.projectChanges.propose, {
    ...scope(f),
    equipmentId: f.equipmentId,
    kind: "specification",
    field: "Cooling capacity",
    value,
    valueType: "number",
    unit: "ton",
    sourceId,
    reason: `Selection at ${value} ton`,
    idempotencyKey: key,
  });
}

async function decide(
  f: Fixture,
  proposalId: Awaited<ReturnType<typeof proposeCapacity>>,
  action: "approve" | "edit" | "reject" | "return",
  extra: { value?: number; unit?: string } = {},
  who: "checker" | "owner" | "engineer" | "peer" = "checker",
) {
  return f[who].mutation(api.projectChanges.decide, {
    ...scope(f),
    proposalId,
    action,
    reason: `Reviewer ${action}`,
    ...extra,
  });
}

async function current(f: Fixture) {
  const data = await f.owner.query(api.projectSpecifications.get, {
    ...scope(f),
    equipmentId: f.equipmentId,
  });
  return data.current.map((row) => `${row.field}=${row.value} ${row.unit}`);
}

test("a pending proposal leaves the approved value until a reviewer approves", async () => {
  const f = await fixture();
  const sourceId = await verifiedSource(f);
  const first = await proposeCapacity(f, 20, sourceId, "p1");
  expect(await current(f)).toEqual([]);
  await decide(f, first, "approve");
  expect(await current(f)).toEqual(["cooling capacity=20 ton"]);

  const second = await proposeCapacity(f, 22, sourceId, "p2");
  expect(await current(f)).toEqual(["cooling capacity=20 ton"]);
  const queue = await f.checker.query(api.projectChanges.queue, scope(f));
  const pending = queue.proposals.find((p) => p._id === second)!;
  expect(pending).toMatchObject({
    status: "pending",
    stale: false,
    current: { value: 20, unit: "ton" },
    source: { revision: "B", citation: "Page 2, row CRAC-1" },
  });

  // The room/system lookup shows the proposal beside the current value.
  const lookup = await f.checker.query(api.projectLookup.search, {
    ...scope(f),
    text: "CRAC-1",
  });
  expect(lookup.groups[0].rows[0].keyValues[0]).toMatchObject({
    state: "current",
    value: 20,
    proposal: { value: 22, hasSource: true },
  });

  await decide(f, second, "approve");
  expect(await current(f)).toEqual(["cooling capacity=22 ton"]);
  const history = await f.checker.query(api.projectSpecifications.get, {
    ...scope(f),
    equipmentId: f.equipmentId,
  });
  expect(history.revisions.map((r) => [r.value, r.status])).toEqual([
    [22, "current"],
    [20, "superseded"],
  ]);
  const latest = history.revisions[0].approval!;
  expect(latest.previousApprovalId).toBe(history.revisions[1].approval!._id);
  expect(latest.reviewedBy).toBe("checker");
  expect(history.revisions[0].createdBy).toBe("engineer");
});

test("only a Lead Engineer, Segment Lead or Enterprise member on the project decides", async () => {
  const f = await fixture();
  const sourceId = await verifiedSource(f);
  const proposalId = await proposeCapacity(f, 20, sourceId, "p1");
  // An Engineer / Designer on the project, and another firm, are refused.
  for (const who of ["engineer"] as const)
    for (const action of ["approve", "return", "reject"] as const)
      await expect(decide(f, proposalId, action, {}, who)).rejects.toThrow(
        "FORBIDDEN",
      );
  await expect(
    f.foreign.mutation(api.projectChanges.decide, {
      ...scope(f),
      proposalId,
      action: "approve",
      reason: "x",
    }),
  ).rejects.toThrow("FORBIDDEN");
  // Someone with no access to the project can't see the queue.
  await expect(
    f.peer.query(api.projectChanges.queue, scope(f)),
  ).rejects.toThrow("FORBIDDEN");
  expect(
    (await f.engineer.query(api.projectChanges.queue, scope(f))).canReview,
  ).toBe(false);
  const queue = await f.checker.query(api.projectChanges.queue, scope(f));
  expect(queue.canReview).toBe(true);
  expect(queue.proposals[0].canApprove).toBe(true);

  // An Enterprise member on the project approves without being named.
  await decide(f, proposalId, "approve", {}, "owner");
  expect(await current(f)).toEqual(["cooling capacity=20 ton"]);
});

test("concurrent proposals: the second one surfaces a conflict until rebased", async () => {
  const f = await fixture();
  const sourceId = await verifiedSource(f);
  const a = await proposeCapacity(f, 20, sourceId, "a");
  const b = await proposeCapacity(f, 25, sourceId, "b", "admin");
  await decide(f, a, "approve");
  const queue = await f.checker.query(api.projectChanges.queue, scope(f));
  expect(queue.proposals.find((p) => p._id === b)).toMatchObject({
    stale: true,
    current: { value: 20 },
  });
  await expect(decide(f, b, "approve")).rejects.toThrow("CONFLICT");
  expect(await current(f)).toEqual(["cooling capacity=20 ton"]);
  // Only the proposer can bring it up to date.
  await expect(
    f.engineer.mutation(api.projectChanges.resubmit, {
      ...scope(f),
      proposalId: b,
      value: 25,
      unit: "ton",
      reason: "Still 25 after the 20 ton approval",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await f.admin.mutation(api.projectChanges.resubmit, {
    ...scope(f),
    proposalId: b,
    value: 25,
    unit: "ton",
    reason: "Still 25 after the 20 ton approval",
  });
  await decide(f, b, "approve");
  expect(await current(f)).toEqual(["cooling capacity=25 ton"]);
});

test("reject, return, resubmit, withdraw and edit are recorded", async () => {
  const f = await fixture();
  const sourceId = await verifiedSource(f);
  const rejected = await proposeCapacity(f, 18, sourceId, "r");
  await decide(f, rejected, "reject");
  await expect(decide(f, rejected, "approve")).rejects.toThrow("NOT_PENDING");

  const returned = await proposeCapacity(f, 19, sourceId, "ret");
  await decide(f, returned, "return");
  await expect(decide(f, returned, "approve")).rejects.toThrow("NOT_PENDING");
  await f.engineer.mutation(api.projectChanges.resubmit, {
    ...scope(f),
    proposalId: returned,
    value: 21,
    unit: "ton",
    reason: "Corrected to the scheduled duty",
  });
  await decide(f, returned, "edit", { value: 21.5 });
  expect(await current(f)).toEqual(["cooling capacity=21.5 ton"]);

  const withdrawn = await proposeCapacity(f, 30, sourceId, "w");
  await expect(
    f.admin.mutation(api.projectChanges.withdraw, {
      ...scope(f),
      proposalId: withdrawn,
      reason: "not mine",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await f.engineer.mutation(api.projectChanges.withdraw, {
    ...scope(f),
    proposalId: withdrawn,
    reason: "Raised in error",
  });

  const queue = await f.checker.query(api.projectChanges.queue, scope(f));
  const byId = new Map(queue.proposals.map((p) => [p._id, p]));
  expect(byId.get(rejected)!.status).toBe("rejected");
  expect(byId.get(withdrawn)!.status).toBe("withdrawn");
  const edited = byId.get(returned)!;
  expect(edited).toMatchObject({
    status: "approved",
    value: 21.5,
    decidedBy: "checker",
  });
  expect(edited.events.map((e) => e.action)).toEqual([
    "proposed",
    "returned",
    "resubmitted",
    "edited_and_approved",
  ]);
});

test("proposals need a cited source and approval needs its revision", async () => {
  const f = await fixture();
  await expect(
    f.engineer.mutation(api.projectChanges.propose, {
      ...scope(f),
      equipmentId: f.equipmentId,
      kind: "specification",
      field: "Cooling capacity",
      value: 20,
      valueType: "number",
      unit: "ton",
      reason: "No source",
      idempotencyKey: "nosource",
    }),
  ).rejects.toThrow("SOURCE_REQUIRED");
  const noRevision = await f.engineer.mutation(
    api.projectSpecifications.addSource,
    { ...scope(f), title: "Email from vendor", citation: "p1" },
  );
  const proposalId = await proposeCapacity(f, 20, noRevision, "p");
  // Same key replays the same proposal rather than duplicating it.
  expect(await proposeCapacity(f, 20, noRevision, "p")).toBe(proposalId);
  await expect(decide(f, proposalId, "approve")).rejects.toThrow(
    "SOURCE_METADATA_REQUIRED",
  );
  expect(await current(f)).toEqual([]);
  const withRevision = await verifiedSource(f);
  await decide(f, await proposeCapacity(f, 20, withRevision, "q"), "approve");
  expect(await current(f)).toEqual(["cooling capacity=20 ton"]);
});

test("a newer source revision marks the value for re-check, not a replacement", async () => {
  const f = await fixture();
  const revB = await verifiedSource(f, "B", "2026-10-20");
  await decide(f, await proposeCapacity(f, 20, revB, "p"), "approve");
  const lookupState = async () =>
    (
      await f.checker.query(api.projectLookup.search, {
        ...scope(f),
        text: "CRAC-1",
      })
    ).groups[0].rows[0].keyValues[0];
  expect(await lookupState()).toMatchObject({ state: "current", value: 20 });
  await f.engineer.mutation(api.projectSpecifications.addSource, {
    ...scope(f),
    title: "synthetic  CRAC selection",
    revision: "C",
    sourceDate: "2026-10-27",
    citation: "Page 2, row CRAC-1",
  });
  expect(await lookupState()).toMatchObject({
    state: "needs_source_check",
    value: 20,
  });
  expect(await current(f)).toEqual(["cooling capacity=20 ton"]);
});

test("matched import rows become register proposals, applied only on approval", async () => {
  const f = await fixture();
  const csv = "Asset ID,Tag,Type,Room\nA-1,CRAC-9,CRAC,Data Hall 1\n";
  const mapping = [
    { field: "sourceKey", column: "Asset ID" },
    { field: "equipmentTag", column: "Tag" },
    { field: "equipmentType", column: "Type" },
    { field: "room", column: "Room" },
  ];
  const first = await f.engineer.mutation(api.projectImport.commit, {
    ...scope(f),
    csv,
    fileName: "schedule-r1.csv",
    fileSize: csv.length,
    mapping,
    resolutions: [],
    idempotencyKey: "i1",
  });
  const csv2 = "Asset ID,Tag,Type,Room\nA-1,CRAC-9,CRAC,Data Hall 2\n";
  const second = await f.engineer.mutation(api.projectImport.commit, {
    ...scope(f),
    csv: csv2,
    fileName: "schedule-r2.csv",
    fileSize: csv2.length,
    mapping,
    resolutions: [],
    idempotencyKey: "i2",
  });
  expect(second.counts.linked).toBe(1);
  const record = await f.t.run(async (ctx) =>
    (await ctx.db.query("projectEquipment").collect()).find(
      (row) => row.equipmentTag === "CRAC-9",
    ),
  );
  expect(record!.room).toBe("Data Hall 1");

  const proposed = await f.engineer.mutation(
    api.projectChanges.proposeFromImport,
    { ...scope(f), importId: second.importId },
  );
  expect(proposed).toEqual({ created: 1, existing: 0 });
  expect(
    await f.engineer.mutation(api.projectChanges.proposeFromImport, {
      ...scope(f),
      importId: second.importId,
    }),
  ).toEqual({ created: 0, existing: 1 });
  expect(
    await f.engineer.mutation(api.projectChanges.proposeFromImport, {
      ...scope(f),
      importId: first.importId,
    }),
  ).toEqual({ created: 0, existing: 0 });

  const queue = await f.checker.query(api.projectChanges.queue, scope(f));
  const proposal = queue.proposals[0];
  expect(proposal).toMatchObject({
    kind: "register",
    field: "room",
    value: "Data Hall 2",
    current: { value: "Data Hall 1" },
    importRow: { fileName: "schedule-r2.csv", rowNumber: 2 },
  });
  await decide(f, proposal._id, "approve");
  const after = await f.t.run((ctx) => ctx.db.get(record!._id));
  expect(after!.room).toBe("Data Hall 2");
  const events = await f.t.run((ctx) =>
    ctx.db.query("projectEquipmentEvents").collect(),
  );
  expect(events.at(-1)).toMatchObject({
    action: "change_approved",
    proposalId: proposal._id,
    actor: "checker",
  });
});

test("details are edited directly until the record is baselined", async () => {
  const f = await fixture({ baselined: false });
  const where = { ...scope(f), equipmentId: f.equipmentId };
  expect(
    await f.engineer.query(api.projectRegister.editState, where),
  ).toMatchObject({ editable: true, canEdit: true, reason: "draft" });

  const edit = (room: string) =>
    f.engineer.mutation(api.projectRegister.editDraft, {
      ...where,
      equipmentTag: "CRAC-1",
      equipmentType: "CRAC",
      room,
      system: "Cooling",
    });
  expect(await edit("Data Hall 2")).toEqual({ changed: 2 });
  const record = await f.t.run((ctx) => ctx.db.get(f.equipmentId));
  expect(record).toMatchObject({ room: "Data Hall 2", system: "Cooling" });
  const events = await f.t.run((ctx) =>
    ctx.db.query("projectEquipmentEvents").collect(),
  );
  expect(events.at(-1)).toMatchObject({
    action: "draft_edited",
    actor: "engineer",
    changes: [
      { field: "room", before: "Data Hall 1", after: "Data Hall 2" },
      { field: "system", after: "Cooling" },
    ],
  });

  // Another firm cannot edit it.
  await expect(
    f.foreign.mutation(api.projectRegister.editDraft, {
      ...where,
      equipmentType: "CRAC",
    }),
  ).rejects.toThrow();

  // Once baselined, details change only through review.
  await f.checker.mutation(api.projectDetails.setBaseline, {
    ...scope(f),
    locked: true,
    label: "IFC",
  });
  expect(
    await f.engineer.query(api.projectRegister.editState, where),
  ).toMatchObject({ editable: false, reason: "baselined" });
  await expect(edit("Data Hall 3")).rejects.toThrow("REVIEW_REQUIRED");

  // Lifting the baseline allows direct edits again.
  await f.checker.mutation(api.projectDetails.setBaseline, {
    ...scope(f),
    locked: false,
  });
  expect(await edit("Data Hall 3")).toEqual({ changed: 1 });
});

test("vocabulary suggests field names and text values used in the project", async () => {
  const f = await fixture({ baselined: false });
  await f.engineer.mutation(api.projectSpecifications.setValue, {
    ...scope(f),
    equipmentId: f.equipmentId,
    field: "Redundancy",
    value: "N+1",
    valueType: "text",
    reason: "Basis of design",
  });
  const sourceId = await verifiedSource(f);
  await proposeCapacity(f, 20, sourceId, "vocab");
  const vocabulary = await f.engineer.query(
    api.projectSpecifications.vocabulary,
    scope(f),
  );
  expect(vocabulary).toEqual([
    { field: "redundancy", valueType: "text", values: ["N+1"] },
  ]);
  await expect(
    f.foreign.query(api.projectSpecifications.vocabulary, scope(f)),
  ).rejects.toThrow();
});

// Decision 21 (2026-12-18): the role decides. A Lead Engineer, Segment Lead or
// Enterprise member who can edit the project approves, including their own
// change. An Engineer / Designer proposes but never decides.
test("leads approve their own and others' changes; engineers only propose", async () => {
  const f = await fixture();
  const sourceId = await verifiedSource(f);

  const own = await proposeCapacity(f, 31, sourceId, "own");
  await expect(decide(f, own, "approve", {}, "engineer")).rejects.toThrow(
    "FORBIDDEN",
  );
  const queue = await f.engineer.query(api.projectChanges.queue, scope(f));
  expect(queue.proposals.find((p) => p._id === own)?.canApprove).toBe(false);
  await decide(f, own, "approve");

  // A Lead Engineer may approve their own change.
  const lead = await f.checker.mutation(api.projectChanges.propose, {
    ...scope(f),
    equipmentId: f.equipmentId,
    kind: "specification",
    field: "Cooling capacity",
    value: 34,
    valueType: "number",
    unit: "ton",
    sourceId,
    reason: "Lead's own selection",
    idempotencyKey: "lead",
  });
  await decide(f, lead, "approve");

  // A Lead Engineer approves an Enterprise member's change.
  const admin = await proposeCapacity(f, 35, sourceId, "admin", "admin");
  await decide(f, admin, "approve");
  expect(await current(f)).toEqual(["cooling capacity=35 ton"]);
});
