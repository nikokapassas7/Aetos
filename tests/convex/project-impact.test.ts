/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import {
  approvedChange,
  fixture,
  scope,
  type Fixture,
} from "./project-fixture";

async function deliverable(
  f: Fixture,
  title: string,
  extra: Partial<{
    ownerSubject: string;
    rooms: string[];
    systems: string[];
  }> = {},
) {
  return f.engineer.mutation(api.projectImpact.createDeliverable, {
    ...scope(f),
    title,
    discipline: "Mechanical",
    ...extra,
  });
}

test("suggested impacts are potential, scoped and not repeated", async () => {
  const f = await fixture();
  const layout = await deliverable(f, "Data Hall 1 cooling layout", {
    ownerSubject: "engineer",
    rooms: ["data hall 1"],
  });
  await deliverable(f, "Electrical single line", { rooms: ["Plant Room"] });
  const proposalId = await approvedChange(f, 20, "c1");

  const first = await f.engineer.mutation(api.projectImpact.suggestImpacts, {
    ...scope(f),
    proposalId,
  });
  expect(first).toEqual({ created: 1, existing: 0 });
  expect(
    await f.engineer.mutation(api.projectImpact.suggestImpacts, {
      ...scope(f),
      proposalId,
    }),
  ).toEqual({ created: 0, existing: 1 });

  const view = await f.engineer.query(api.projectImpact.forChange, {
    ...scope(f),
    proposalId,
  });
  expect(view.notice).toContain("not an exhaustive check");
  expect(view.links).toHaveLength(1);
  expect(view.links[0]).toMatchObject({
    deliverableId: layout,
    relation: "suggested",
    disposition: "open",
    basis: expect.stringContaining("covers room Data Hall 1"),
  });
  // Another firm, and an engineer with no tie to the project, see nothing.
  await expect(
    f.foreign.query(api.projectImpact.forChange, { ...scope(f), proposalId }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.peer.query(api.projectImpact.timeline, scope(f)),
  ).rejects.toThrow("FORBIDDEN");
});

test("owners record dispositions with a reason; unresolved impacts block all-clear", async () => {
  const f = await fixture();
  await deliverable(f, "Cooling layout", {
    ownerSubject: "engineer",
    systems: [],
    rooms: ["Data Hall 1"],
  });
  const proposalId = await approvedChange(f, 20, "c1");
  await f.engineer.mutation(api.projectImpact.suggestImpacts, {
    ...scope(f),
    proposalId,
  });
  const link = (
    await f.engineer.query(api.projectImpact.forChange, {
      ...scope(f),
      proposalId,
    })
  ).links[0];

  expect(
    await f.engineer.query(api.projectImpact.summary, scope(f)),
  ).toMatchObject({ unresolved: 1, allClear: false });

  // A reason is mandatory; a stranger to the deliverable cannot answer for it.
  await expect(
    f.engineer.mutation(api.projectImpact.recordDisposition, {
      ...scope(f),
      linkId: link._id,
      disposition: "not_affected",
      reason: "  ",
    }),
  ).rejects.toThrow("INVALID_DETAILS");
  await f.admin.mutation(api.projectImpact.createDeliverable, {
    ...scope(f),
    title: "Other",
  });

  await f.engineer.mutation(api.projectImpact.recordDisposition, {
    ...scope(f),
    linkId: link._id,
    disposition: "needs_clarification",
    reason: "Is the load still 20 ton?",
  });
  // Needing clarification is not resolved.
  expect(
    (await f.engineer.query(api.projectImpact.summary, scope(f))).allClear,
  ).toBe(false);

  await f.engineer.mutation(api.projectImpact.recordDisposition, {
    ...scope(f),
    linkId: link._id,
    disposition: "updated",
    reason: "Resized CRAC-1 on sheet M-101",
  });
  const summary = await f.engineer.query(api.projectImpact.summary, scope(f));
  expect(summary).toMatchObject({ unresolved: 0, allClear: true });
  const after = (
    await f.engineer.query(api.projectImpact.forChange, {
      ...scope(f),
      proposalId,
    })
  ).links[0];
  expect(after).toMatchObject({
    disposition: "updated",
    dispositionBy: "engineer",
    reason: "Resized CRAC-1 on sheet M-101",
  });
  expect(after.events.map((e) => e.action)).toEqual([
    "linked",
    "needs_clarification",
    "updated",
  ]);

  // A later change to the same equipment raises its own open impact.
  const second = await approvedChange(f, 22, "c2");
  await f.engineer.mutation(api.projectImpact.suggestImpacts, {
    ...scope(f),
    proposalId: second,
  });
  expect(
    (await f.engineer.query(api.projectImpact.summary, scope(f))).unresolved,
  ).toBe(1);
});

test("only the owner or an authority answers; waivers need an authority and a reason", async () => {
  const f = await fixture();
  await deliverable(f, "Cooling layout", {
    ownerSubject: "engineer",
    rooms: ["Data Hall 1"],
  });
  const proposalId = await approvedChange(f, 20, "c1");
  await f.engineer.mutation(api.projectImpact.suggestImpacts, {
    ...scope(f),
    proposalId,
  });
  const linkId = (
    await f.engineer.query(api.projectImpact.forChange, {
      ...scope(f),
      proposalId,
    })
  ).links[0]._id;
  const record = (
    who: "engineer" | "admin" | "checker" | "foreign",
    disposition: "waived" | "not_affected",
    reason = "Because",
  ) =>
    f[who].mutation(api.projectImpact.recordDisposition, {
      ...scope(f),
      linkId,
      disposition,
      reason,
    });

  await expect(record("engineer", "waived")).rejects.toThrow("FORBIDDEN");
  await expect(record("foreign", "not_affected")).rejects.toThrow("FORBIDDEN");
  await record("checker", "waived", "Layout frozen; handled by RFI-4");
  expect(
    await f.engineer.query(api.projectImpact.summary, scope(f)),
  ).toMatchObject({ unresolved: 0 });
  // Reopening puts it back in front of the owner.
  await f.checker.mutation(api.projectImpact.reopen, {
    ...scope(f),
    linkId,
    reason: "Waiver withdrawn",
  });
  expect(
    (await f.engineer.query(api.projectImpact.summary, scope(f))).unresolved,
  ).toBe(1);
  await record("engineer", "not_affected", "Layout is for hall 2 only");
});

test("a pending change carries no required disposition", async () => {
  const f = await fixture();
  await deliverable(f, "Cooling layout", { rooms: ["Data Hall 1"] });
  const source = await (async () => {
    const { verifiedSource } = await import("./project-fixture");
    return verifiedSource(f);
  })();
  const proposalId = await f.engineer.mutation(api.projectChanges.propose, {
    ...scope(f),
    equipmentId: f.equipmentId,
    kind: "register",
    field: "room",
    value: "Data Hall 2",
    valueType: "text",
    sourceId: source,
    reason: "Moved",
    idempotencyKey: "r1",
  });
  await f.engineer.mutation(api.projectImpact.suggestImpacts, {
    ...scope(f),
    proposalId,
  });
  expect(
    (await f.engineer.query(api.projectImpact.summary, scope(f))).allClear,
  ).toBe(true);
  const link = (
    await f.engineer.query(api.projectImpact.forChange, {
      ...scope(f),
      proposalId,
    })
  ).links[0];
  await expect(
    f.checker.mutation(api.projectImpact.recordDisposition, {
      ...scope(f),
      linkId: link._id,
      disposition: "updated",
      reason: "x",
    }),
  ).rejects.toThrow("CHANGE_NOT_APPROVED");
});

test("the timeline filters by room, system, discipline, status and deliverable", async () => {
  const f = await fixture();
  const layout = await deliverable(f, "Cooling layout", {
    rooms: ["Data Hall 1"],
  });
  const approved = await approvedChange(f, 20, "c1");
  await f.engineer.mutation(api.projectImpact.suggestImpacts, {
    ...scope(f),
    proposalId: approved,
  });
  await approvedChange(f, 22, "c2");
  const base = scope(f);
  const all = await f.checker.query(api.projectImpact.timeline, base);
  expect(all).toHaveLength(2);
  const newest = all[0];
  expect(newest).toMatchObject({
    status: "approved",
    previous: { value: 20, unit: "ton" },
    proposed: { value: 22, unit: "ton" },
    source: { revision: "B" },
    decidedByLabel: "Synthetic Checker",
  });
  expect(
    await f.checker.query(api.projectImpact.timeline, {
      ...base,
      deliverableId: layout,
    }),
  ).toHaveLength(1);
  expect(
    await f.checker.query(api.projectImpact.timeline, {
      ...base,
      room: "Plant Room",
    }),
  ).toHaveLength(0);
  expect(
    await f.checker.query(api.projectImpact.timeline, {
      ...base,
      room: "data hall 1",
      status: "approved",
    }),
  ).toHaveLength(2);
  expect(
    await f.checker.query(api.projectImpact.timeline, {
      ...base,
      status: "pending",
    }),
  ).toHaveLength(0);
  expect(
    await f.checker.query(api.projectImpact.timeline, {
      ...base,
      from: Date.now() + 100000,
    }),
  ).toHaveLength(0);
  await expect(
    f.foreign.query(api.projectImpact.timeline, base),
  ).rejects.toThrow("FORBIDDEN");
});

test("deliverable owners must be able to open the project", async () => {
  const f = await fixture();
  await expect(
    deliverable(f, "Layout", { ownerSubject: "peer" }),
  ).rejects.toThrow("OWNER_NOT_ON_PROJECT");
  await deliverable(f, "Layout", { ownerSubject: "checker" });
});
