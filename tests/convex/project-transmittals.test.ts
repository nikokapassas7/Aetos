/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import { fixture, scope, type Fixture } from "./project-fixture";

// Two deliverables; the first has an accepted revision, the second is draft.
async function deliverables(f: Fixture) {
  const make = (title: string) =>
    f.engineer.mutation(api.projectImpact.createDeliverable, {
      ...scope(f),
      title,
      ownerSubject: "engineer",
      reviewerSubject: "checker",
    });
  const layout = await make("Layout");
  const schedule = await make("Schedule");
  const submissionId = await f.engineer.mutation(api.projectReview.submit, {
    ...scope(f),
    deliverableId: layout,
    revisionLabel: "Rev A",
    documentRef: "M-101 Rev A",
    expectedSeq: 0,
  });
  await f.checker.mutation(api.projectReview.decide, {
    ...scope(f),
    submissionId,
    action: "accept",
    comment: "ok",
  });
  return { layout, schedule };
}
const assemble = (
  f: Fixture,
  ids: Awaited<ReturnType<typeof deliverables>>["layout"][],
  extra: { overrideReason?: string } = {},
  who: "admin" | "checker" | "engineer" = "admin",
) =>
  f[who].mutation(api.projectTransmittals.assemble, {
    ...scope(f),
    title: "Tender set",
    purpose: "Tender",
    deliverableIds: ids,
    ...extra,
  });
const list = (f: Fixture) =>
  f.admin.query(api.projectTransmittals.packages, scope(f));

test("a package snapshots the exact accepted revisions", async () => {
  const f = await fixture();
  const { layout } = await deliverables(f);
  const id = await assemble(f, [layout]);
  const data = await list(f);
  expect(data.notice).toContain("does not send anything");
  expect(data.packages[0]).toMatchObject({
    _id: id,
    number: 1,
    items: [{ deliverableTitle: "Layout", revisionLabel: "Rev A", flags: [] }],
  });

  // A later revision does not alter the snapshot.
  await f.engineer.mutation(api.projectReview.startRevision, {
    ...scope(f),
    deliverableId: layout,
    reason: "Change",
  });
  const sub = await f.engineer.mutation(api.projectReview.submit, {
    ...scope(f),
    deliverableId: layout,
    revisionLabel: "Rev B",
    documentRef: "M-101 Rev B",
    expectedSeq: 1,
  });
  await f.checker.mutation(api.projectReview.decide, {
    ...scope(f),
    submissionId: sub,
    action: "accept",
    comment: "ok",
  });
  expect((await list(f)).packages[0].items[0].revisionLabel).toBe("Rev A");
});

test("draft, blocked or unanswered work needs an authorised override with a reason", async () => {
  const f = await fixture();
  const { layout, schedule } = await deliverables(f);
  await expect(assemble(f, [layout, schedule])).rejects.toThrow(
    "OVERRIDE_REQUIRED",
  );
  // A blank reason doesn't count.
  await expect(
    assemble(f, [layout, schedule], { overrideReason: "  " }),
  ).rejects.toThrow("OVERRIDE_REQUIRED");
  await assemble(f, [layout, schedule], {
    overrideReason: "Issued for tender comment only",
  });
  const pkg = (await list(f)).packages[0];
  expect(pkg.override).toMatchObject({
    reason: "Issued for tender comment only",
    by: "admin",
  });
  expect(
    pkg.items.find((i) => i.deliverableTitle === "Schedule")!.flags,
  ).toEqual(["Output not accepted"]);

  // An accepted deliverable with an open blocker also needs an override.
  await f.engineer.mutation(api.projectReview.raiseBlocker, {
    ...scope(f),
    deliverableId: layout,
    description: "RFI",
  });
  await expect(assemble(f, [layout])).rejects.toThrow("OVERRIDE_REQUIRED");
});

test("only authorised users assemble, log or reissue; other firms see nothing", async () => {
  const f = await fixture();
  const { layout } = await deliverables(f);
  await expect(assemble(f, [layout], {}, "engineer")).rejects.toThrow(
    "FORBIDDEN",
  );
  const id = await assemble(f, [layout], {}, "checker");
  await expect(
    f.engineer.mutation(api.projectTransmittals.reissue, {
      ...scope(f),
      packageId: id,
      reason: "x",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.foreign.query(api.projectTransmittals.packages, scope(f)),
  ).rejects.toThrow("FORBIDDEN");
  // Engineers on the project can read the log but not change it.
  const view = await f.engineer.query(
    api.projectTransmittals.packages,
    scope(f),
  );
  expect(view.canIssue).toBe(false);
  expect(view.packages).toHaveLength(1);
});

test("transmittals record recipients and method; receipt is an event, not an edit; reissue keeps history", async () => {
  const f = await fixture();
  const { layout } = await deliverables(f);
  const id = await assemble(f, [layout]);
  const sentAt = Date.now() - 3600_000;
  await expect(
    f.admin.mutation(api.projectTransmittals.logTransmittal, {
      ...scope(f),
      packageId: id,
      recipients: [],
      method: "email",
      sentAt,
      purpose: "Tender",
    }),
  ).rejects.toThrow("INVALID_DETAILS");
  await expect(
    f.admin.mutation(api.projectTransmittals.logTransmittal, {
      ...scope(f),
      packageId: id,
      recipients: [{ name: "A" }],
      method: "email",
      sentAt: Date.now() + 10 * 86400000,
      purpose: "Tender",
    }),
  ).rejects.toThrow("INVALID_DETAILS");
  const transmittalId = await f.admin.mutation(
    api.projectTransmittals.logTransmittal,
    {
      ...scope(f),
      packageId: id,
      recipients: [{ name: "Synthetic Client", organisation: "Synthetic Co" }],
      method: "email",
      sentAt,
      purpose: "Tender",
      reference: "Message-ID 123",
    },
  );
  await f.admin.mutation(api.projectTransmittals.addTransmittalEvent, {
    ...scope(f),
    transmittalId,
    action: "receipt_confirmed",
    detail: "Client replied acknowledging receipt",
  });
  const first = (await list(f)).packages[0];
  expect(first.transmittals[0]).toMatchObject({
    method: "email",
    sentAt,
    loggedBy: "admin",
    recipients: [{ name: "Synthetic Client" }],
  });
  expect(first.transmittals[0].events[0].action).toBe("receipt_confirmed");

  // Reissue after a new accepted revision: a new package, the original intact.
  await f.engineer.mutation(api.projectReview.startRevision, {
    ...scope(f),
    deliverableId: layout,
    reason: "Change",
  });
  const sub = await f.engineer.mutation(api.projectReview.submit, {
    ...scope(f),
    deliverableId: layout,
    revisionLabel: "Rev B",
    documentRef: "M-101 Rev B",
    expectedSeq: 1,
  });
  await f.checker.mutation(api.projectReview.decide, {
    ...scope(f),
    submissionId: sub,
    action: "accept",
    comment: "ok",
  });
  const second = await f.admin.mutation(api.projectTransmittals.reissue, {
    ...scope(f),
    packageId: id,
    reason: "Layout revised after client comment",
  });
  const after = await list(f);
  const newest = after.packages.find((p) => p._id === second)!;
  const original = after.packages.find((p) => p._id === id)!;
  expect(newest).toMatchObject({
    number: 2,
    reissueOfId: id,
    reissueReason: "Layout revised after client comment",
    items: [{ revisionLabel: "Rev B" }],
    transmittals: [],
  });
  expect(original).toMatchObject({
    replacedByLaterIssue: true,
    items: [{ revisionLabel: "Rev A" }],
  });
  expect(original.transmittals).toHaveLength(1);
});
