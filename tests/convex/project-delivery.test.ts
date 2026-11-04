/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import { fixture, scope, type Fixture } from "./project-fixture";

const TODAY = "2026-11-04";

async function instantiate(f: Fixture, templateRef = "starter:mechanical") {
  return f.engineer.mutation(api.projectDelivery.instantiate, {
    ...scope(f),
    templateRef,
  });
}
const matrix = (f: Fixture, who: "engineer" | "checker" = "engineer") =>
  f[who].query(api.projectDelivery.matrix, { ...scope(f), today: TODAY });

test("a starter template becomes an editable stage and deliverable matrix", async () => {
  const f = await fixture();
  expect(await instantiate(f)).toEqual({ stages: 3, deliverables: 7 });
  const data = await matrix(f);
  expect(data.stages.map((s) => s.name)).toEqual([
    "Concept",
    "Design development",
    "Construction documents",
  ]);
  expect(data.stages[1].deliverables.map((d) => d.title)).toContain(
    "Equipment schedule",
  );
  // The project can reshape its own stages without a forced taxonomy.
  const added = await f.engineer.mutation(api.projectDelivery.addStage, {
    ...scope(f),
    name: "Commissioning",
  });
  await f.engineer.mutation(api.projectDelivery.renameStage, {
    ...scope(f),
    stageId: added,
    name: "Commissioning and handover",
  });
  const after = await matrix(f);
  expect(after.stages.at(-1)).toMatchObject({
    name: "Commissioning and handover",
    order: 4,
  });
  await expect(
    f.peer.query(api.projectDelivery.matrix, { ...scope(f), today: TODAY }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.foreign.mutation(api.projectDelivery.instantiate, {
      ...scope(f),
      templateRef: "starter:mechanical",
    }),
  ).rejects.toThrow("FORBIDDEN");
});

test("template versions and project copies are isolated", async () => {
  const f = await fixture();
  const v1 = await f.owner.mutation(api.projectDelivery.saveTemplate, {
    firmId: f.firmId,
    name: "Data centre",
    stages: [{ name: "Design", deliverables: [{ title: "Cooling plan" }] }],
  });
  // Engineers cannot save firm templates.
  await expect(
    f.engineer.mutation(api.projectDelivery.saveTemplate, {
      firmId: f.firmId,
      name: "Mine",
      stages: [{ name: "x", deliverables: [] }],
    }),
  ).rejects.toThrow("FORBIDDEN");
  await instantiate(f, v1);
  const second = await f.owner.mutation(api.projectDelivery.saveTemplate, {
    firmId: f.firmId,
    name: "data  centre",
    stages: [
      {
        name: "Design",
        deliverables: [{ title: "Cooling plan" }, { title: "Power plan" }],
      },
    ],
  });
  const listed = await f.owner.query(api.projectDelivery.templates, {
    firmId: f.firmId,
  });
  const firm = listed.templates.filter((t) => t.source === "firm");
  expect(firm).toHaveLength(1);
  expect(firm[0]).toMatchObject({ ref: second, version: 2 });
  // The earlier project keeps its version-1 copy.
  const data = await matrix(f);
  expect(data.stages[0]).toMatchObject({ templateVersion: 1 });
  expect(data.stages[0].deliverables).toHaveLength(1);
  // A new project from the new version does not alter the first.
  await instantiate(f, second);
  const both = await matrix(f);
  expect(both.stages.map((s) => s.deliverables.length)).toEqual([1, 2]);
});

test("assignments log every change and keep completed work closed", async () => {
  const f = await fixture();
  await instantiate(f);
  const first = (await matrix(f)).stages[0].deliverables[0];
  await f.engineer.mutation(api.projectDelivery.assign, {
    ...scope(f),
    deliverableId: first._id,
    ownerSubject: "engineer",
    reviewerSubject: "checker",
    dueDate: "2026-11-01",
    reason: "Kick-off",
  });
  let row = (await matrix(f)).stages[0].deliverables.find(
    (d) => d._id === first._id,
  )!;
  expect(row).toMatchObject({
    ownerSubject: "engineer",
    reviewerSubject: "checker",
    dueDate: "2026-11-01",
    overdue: true,
  });
  // People who can't open the project cannot be named; dates are validated.
  await expect(
    f.engineer.mutation(api.projectDelivery.assign, {
      ...scope(f),
      deliverableId: first._id,
      ownerSubject: "peer",
    }),
  ).rejects.toThrow("OWNER_NOT_ON_PROJECT");
  await expect(
    f.engineer.mutation(api.projectDelivery.assign, {
      ...scope(f),
      deliverableId: first._id,
      dueDate: "tomorrow",
    }),
  ).rejects.toThrow("INVALID_DETAILS");
  await f.engineer.mutation(api.projectDelivery.assign, {
    ...scope(f),
    deliverableId: first._id,
    ownerSubject: "checker",
    reason: "Workload",
  });
  const history = await f.engineer.query(api.projectDelivery.history, {
    ...scope(f),
    deliverableId: first._id,
  });
  expect(history.map((e) => [e.action, e.from, e.to])).toEqual([
    ["created", undefined, undefined],
    ["owner_changed", undefined, "engineer@example.test"],
    ["reviewer_changed", undefined, "checker@example.test"],
    ["due_date_changed", undefined, "2026-11-01"],
    ["owner_changed", "engineer@example.test", "checker@example.test"],
  ]);
  // Work states: only the owner or an authority moves them.
  await expect(
    f.engineer.mutation(api.projectDelivery.setWorkStatus, {
      ...scope(f),
      deliverableId: first._id,
      status: "in_progress",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await f.checker.mutation(api.projectDelivery.setWorkStatus, {
    ...scope(f),
    deliverableId: first._id,
    status: "in_progress",
  });
  // Accepted output is closed to reassignment.
  await f.t.run((ctx) =>
    ctx.db.patch(first._id, { workStatus: "accepted" as const }),
  );
  await expect(
    f.engineer.mutation(api.projectDelivery.assign, {
      ...scope(f),
      deliverableId: first._id,
      ownerSubject: "engineer",
    }),
  ).rejects.toThrow("DELIVERABLE_COMPLETED");
  row = (await matrix(f)).stages[0].deliverables.find(
    (d) => d._id === first._id,
  )!;
  expect(row.overdue).toBe(false);
});

test("my work groups by project and stage and drops people who lost access", async () => {
  const f = await fixture();
  await instantiate(f);
  const [a, b] = (await matrix(f)).stages[1].deliverables;
  await f.engineer.mutation(api.projectDelivery.assign, {
    ...scope(f),
    deliverableId: a._id,
    ownerSubject: "checker",
    dueDate: "2026-11-10",
  });
  await f.engineer.mutation(api.projectDelivery.assign, {
    ...scope(f),
    deliverableId: b._id,
    reviewerSubject: "checker",
    dueDate: "2026-11-02",
  });
  const mine = await f.checker.query(api.projectDelivery.myWork, {
    firmId: f.firmId,
    today: TODAY,
  });
  expect(mine.map((i) => [i.title, i.roles, i.overdue, i.stageName])).toEqual([
    [b.title, ["reviewer"], true, "Design development"],
    [a.title, ["owner"], false, "Design development"],
  ]);
  expect(mine[0].projectName).toBe("Synthetic DC");
  // Nobody else sees them, and another firm cannot ask.
  expect(
    await f.engineer.query(api.projectDelivery.myWork, {
      firmId: f.firmId,
      today: TODAY,
    }),
  ).toEqual([]);
  await expect(
    f.foreign.query(api.projectDelivery.myWork, {
      firmId: f.firmId,
      today: TODAY,
    }),
  ).rejects.toThrow("FORBIDDEN");

  // Removing the reviewer role strips their access; the PM sees who needs a
  // new owner and the person's list is refused.
  await f.owner.mutation(api.projectChanges.setReviewer, {
    ...scope(f),
    subject: "checker",
    active: false,
  });
  expect(
    await f.checker
      .query(api.projectDelivery.myWork, { firmId: f.firmId, today: TODAY })
      .then((rows) => rows.length),
  ).toBe(0);
  const flagged = (await matrix(f)).stages[1].deliverables.filter(
    (d) => d.needsReassignment,
  );
  expect(flagged.map((d) => d._id).sort()).toEqual([a._id, b._id].sort());
  await f.t.run(async (ctx) => {
    const m = await ctx.db
      .query("memberships")
      .withIndex("by_firm_and_subject", (q) =>
        q.eq("firmId", f.firmId).eq("subject", "checker"),
      )
      .unique();
    await ctx.db.patch(m!._id, { status: "inactive" });
  });
  await expect(
    f.checker.query(api.projectDelivery.myWork, {
      firmId: f.firmId,
      today: TODAY,
    }),
  ).rejects.toThrow("FORBIDDEN");
});
