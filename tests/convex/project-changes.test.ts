/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";
const modules = import.meta.glob("../../convex/**/*.{ts,js}");

// Synthetic firm: an owner, an admin, two engineers and a named reviewer who
// is a Lead Engineer with no other tie to the project.
async function fixture() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const firmId = await ctx.db.insert("firms", {
      name: "Synthetic",
      ownerSubject: "owner",
      createdAt: 1,
    });
    const foreignFirm = await ctx.db.insert("firms", {
      name: "Foreign",
      ownerSubject: "foreign",
      createdAt: 1,
    });
    for (const [subject, role] of [
      ["owner", "owner"],
      ["admin", "admin"],
      ["engineer", "engineer"],
      ["peer", "engineer"],
      ["checker", "lead_engineer"],
    ] as const)
      await ctx.db.insert("memberships", {
        firmId,
        subject,
        email: `${subject}@example.test`,
        role,
        status: "active",
        createdAt: 1,
      });
    await ctx.db.insert("memberships", {
      firmId: foreignFirm,
      subject: "foreign",
      role: "owner",
      status: "active",
      createdAt: 1,
    });
    const projectId = await ctx.db.insert("projects", {
      firmId,
      name: "Synthetic DC",
      siteName: "Synthetic",
      createdBy: "engineer",
      createdAt: 1,
    });
    const equipmentId = await ctx.db.insert("projectEquipment", {
      firmId,
      projectId,
      equipmentTag: "CRAC-1",
      equipmentType: "CRAC",
      room: "Data Hall 1",
      createdBy: "engineer",
      createdAt: 1,
      updatedAt: 1,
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
    return { firmId, projectId, equipmentId };
  });
  const f = {
    t,
    ...ids,
    owner: t.withIdentity({ subject: "owner", name: "Synthetic Owner" }),
    admin: t.withIdentity({ subject: "admin" }),
    engineer: t.withIdentity({ subject: "engineer", name: "Synthetic Eng" }),
    peer: t.withIdentity({ subject: "peer" }),
    checker: t.withIdentity({ subject: "checker", name: "Synthetic Checker" }),
    foreign: t.withIdentity({ subject: "foreign" }),
  };
  await f.owner.mutation(api.projectChanges.setReviewer, {
    firmId: f.firmId,
    projectId: f.projectId,
    subject: "checker",
    active: true,
  });
  return f;
}
type Fixture = Awaited<ReturnType<typeof fixture>>;
const scope = (f: Fixture) => ({ firmId: f.firmId, projectId: f.projectId });

async function verifiedSource(
  f: Fixture,
  revision = "B",
  sourceDate = "2026-10-20",
) {
  const sourceId = await f.engineer.mutation(
    api.projectSpecifications.addSource,
    {
      ...scope(f),
      title: "Synthetic CRAC selection",
      revision,
      sourceDate,
      citation: "Page 2, row CRAC-1",
    },
  );
  await f.checker.mutation(api.projectSpecifications.checkSource, {
    ...scope(f),
    sourceId,
    status: "available",
    reason: "Opened and read the selection",
  });
  return sourceId;
}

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

test("only a named project reviewer can decide", async () => {
  const f = await fixture();
  const sourceId = await verifiedSource(f);
  const proposalId = await proposeCapacity(f, 20, sourceId, "p1");
  // The proposer, an un-named owner and another firm are all refused.
  await expect(
    decide(f, proposalId, "approve", {}, "engineer"),
  ).rejects.toThrow("FORBIDDEN");
  await expect(decide(f, proposalId, "approve", {}, "owner")).rejects.toThrow(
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
  // Engineers cannot name reviewers; the named reviewer can see the project.
  await expect(
    f.engineer.mutation(api.projectChanges.setReviewer, {
      ...scope(f),
      subject: "engineer",
      active: true,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.peer.query(api.projectChanges.queue, scope(f)),
  ).rejects.toThrow("FORBIDDEN");
  const queue = await f.checker.query(api.projectChanges.queue, scope(f));
  expect(queue.canReview).toBe(true);
  expect(queue.reviewers).toEqual([
    { subject: "checker", label: "checker@example.test" },
  ]);

  // Removing the reviewer removes the authority; the owner can name themself.
  await f.owner.mutation(api.projectChanges.setReviewer, {
    ...scope(f),
    subject: "checker",
    active: false,
  });
  await expect(decide(f, proposalId, "approve")).rejects.toThrow("FORBIDDEN");
  await f.owner.mutation(api.projectChanges.setReviewer, {
    ...scope(f),
    subject: "owner",
    active: true,
  });
  await decide(f, proposalId, "approve", {}, "owner");
  expect(await current(f)).toEqual(["cooling capacity=20 ton"]);
  const removed = await f.t.run((ctx) =>
    ctx.db.query("projectReviewers").collect(),
  );
  expect(removed.find((row) => row.subject === "checker")).toMatchObject({
    active: false,
    removedBy: "owner",
  });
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
    editedFrom: { value: 21, unit: "ton" },
    decidedBy: "checker",
  });
  expect(edited.events.map((e) => e.action)).toEqual([
    "proposed",
    "returned",
    "resubmitted",
    "edited_and_approved",
  ]);
});

test("proposals need a cited source and approval needs a checked one", async () => {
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
  const unchecked = await f.engineer.mutation(
    api.projectSpecifications.addSource,
    {
      ...scope(f),
      title: "Unchecked",
      revision: "A",
      sourceDate: "2026-10-01",
      citation: "p1",
    },
  );
  const proposalId = await proposeCapacity(f, 20, unchecked, "p");
  // Same key replays the same proposal rather than duplicating it.
  expect(await proposeCapacity(f, 20, unchecked, "p")).toBe(proposalId);
  await expect(decide(f, proposalId, "approve")).rejects.toThrow(
    "SOURCE_NOT_VERIFIED",
  );
  expect(await current(f)).toEqual([]);
});

test("a newer source revision is a review signal, not a replacement", async () => {
  const f = await fixture();
  const revB = await verifiedSource(f, "B", "2026-10-20");
  await decide(f, await proposeCapacity(f, 20, revB, "p"), "approve");
  await f.engineer.mutation(api.projectSpecifications.addSource, {
    ...scope(f),
    title: "synthetic  CRAC selection",
    revision: "C",
    sourceDate: "2026-10-27",
    citation: "Page 2, row CRAC-1",
  });
  const queue = await f.checker.query(api.projectChanges.queue, scope(f));
  expect(queue.signals).toHaveLength(1);
  expect(queue.signals[0]).toMatchObject({
    field: "cooling capacity",
    value: 20,
    source: { revision: "B", newerSource: { revision: "C" } },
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
    origin: "import",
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

test("a never-approved item's details are edited directly until review starts", async () => {
  const f = await fixture();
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

  // Another firm cannot edit or read it.
  await expect(
    f.foreign.mutation(api.projectRegister.editDraft, {
      ...where,
      equipmentType: "CRAC",
    }),
  ).rejects.toThrow();

  // Once a proposal is waiting, the details change only through review.
  const sourceId = await verifiedSource(f);
  const proposalId = await proposeCapacity(f, 20, sourceId, "draft-lock");
  expect(
    await f.engineer.query(api.projectRegister.editState, where),
  ).toMatchObject({ editable: false, reason: "in_review" });
  await expect(edit("Data Hall 3")).rejects.toThrow("REVIEW_REQUIRED");

  // And after approval it stays locked.
  await decide(f, proposalId, "approve");
  expect(
    await f.engineer.query(api.projectRegister.editState, where),
  ).toMatchObject({ editable: false, reason: "approved" });
  await expect(edit("Data Hall 3")).rejects.toThrow("REVIEW_REQUIRED");
});

test("vocabulary suggests field names and text values used in the project", async () => {
  const f = await fixture();
  await f.engineer.mutation(api.projectSpecifications.createDraft, {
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

// Product owner, 2026-11-13: a Lead Engineer may approve their own change; an
// Engineer / Designer's change needs a Lead Engineer, Segment Lead or
// Enterprise reviewer.
test("an Engineer / Designer's change needs a more senior reviewer", async () => {
  const f = await fixture();
  const sourceId = await verifiedSource(f);
  for (const subject of ["peer", "engineer"])
    await f.owner.mutation(api.projectChanges.setReviewer, {
      ...scope(f),
      subject,
      active: true,
    });

  // An engineer reviewer cannot approve their own or another engineer's change.
  const own = await proposeCapacity(f, 31, sourceId, "own");
  await expect(decide(f, own, "approve", {}, "engineer")).rejects.toThrow(
    "APPROVER_ROLE",
  );
  await expect(
    decide(f, own, "edit", { value: 32, unit: "ton" }, "peer"),
  ).rejects.toThrow("APPROVER_ROLE");
  const queue = await f.peer.query(api.projectChanges.queue, scope(f));
  expect(queue.proposals.find((p) => p._id === own)?.canApprove).toBe(false);
  // They can still send it back.
  await decide(f, own, "return", {}, "peer");

  // A Lead Engineer reviewer approves an engineer's change.
  const second = await proposeCapacity(f, 33, sourceId, "second");
  expect(
    (await f.checker.query(api.projectChanges.queue, scope(f))).proposals.find(
      (p) => p._id === second,
    )?.canApprove,
  ).toBe(true);
  await decide(f, second, "approve");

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

  // An engineer reviewer may approve an Enterprise member's change.
  const admin = await proposeCapacity(f, 35, sourceId, "admin", "admin");
  await decide(f, admin, "approve", {}, "peer");
});
