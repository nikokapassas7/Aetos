/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import {
  approvedChange,
  fixture,
  scope,
  type Fixture,
} from "./project-fixture";

const TODAY = "2026-11-04";

// A project with one stage holding two required deliverables owned by the
// engineer and reviewed by the checker.
async function staged(f: Fixture) {
  const stageId = await f.engineer.mutation(api.projectDelivery.addStage, {
    ...scope(f),
    name: "Design development",
  });
  const make = (title: string, extra: { required?: boolean } = {}) =>
    f.engineer.mutation(api.projectImpact.createDeliverable, {
      ...scope(f),
      title,
      stageId,
      ownerSubject: "engineer",
      reviewerSubject: "checker",
      rooms: ["Data Hall 1"],
      ...extra,
    });
  return {
    stageId,
    layout: await make("Layout"),
    schedule: await make("Schedule"),
  };
}
const readiness = (f: Fixture) =>
  f.engineer.query(api.projectReview.readiness, { ...scope(f), today: TODAY });
const submit = (
  f: Fixture,
  deliverableId: Awaited<ReturnType<typeof staged>>["layout"],
  label: string,
  expectedSeq: number,
) =>
  f.engineer.mutation(api.projectReview.submit, {
    ...scope(f),
    deliverableId,
    revisionLabel: label,
    documentRef: `M-101 ${label}`,
    expectedSeq,
  });
const accept = (f: Fixture, submissionId: Awaited<ReturnType<typeof submit>>) =>
  f.checker.mutation(api.projectReview.decide, {
    ...scope(f),
    submissionId,
    action: "accept",
    comment: "Checked against schedule",
  });

test("submit, return, resubmit and accept keep every revision on record", async () => {
  const f = await fixture();
  const { layout } = await staged(f);
  const first = await submit(f, layout, "Rev A", 0);
  // A stale view of the revision count is a conflict; a second submission
  // while one is waiting is refused.
  await expect(submit(f, layout, "Rev A2", 0)).rejects.toThrow(
    "ALREADY_SUBMITTED",
  );
  // Only the assigned reviewer decides, never the submitter, and a return
  // needs a comment.
  await expect(
    f.engineer.mutation(api.projectReview.decide, {
      ...scope(f),
      submissionId: first,
      action: "accept",
      comment: "",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.owner.mutation(api.projectReview.decide, {
      ...scope(f),
      submissionId: first,
      action: "accept",
      comment: "",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.checker.mutation(api.projectReview.decide, {
      ...scope(f),
      submissionId: first,
      action: "return",
      comment: " ",
    }),
  ).rejects.toThrow("INVALID_DETAILS");
  await f.checker.mutation(api.projectReview.decide, {
    ...scope(f),
    submissionId: first,
    action: "return",
    comment: "Chilled water size differs from the schedule",
  });
  // Concurrent/second decision on a decided revision is refused.
  await expect(accept(f, first)).rejects.toThrow("NOT_PENDING");

  await expect(submit(f, layout, "Rev B", 0)).rejects.toThrow("CONFLICT");
  const second = await submit(f, layout, "Rev B", 1);
  await accept(f, second);
  const view = await f.engineer.query(api.projectReview.forDeliverable, {
    ...scope(f),
    deliverableId: layout,
  });
  expect(view.submissions.map((s) => [s.revisionLabel, s.status])).toEqual([
    ["Rev B", "accepted"],
    ["Rev A", "returned"],
  ]);
  expect(view.submissions[1].decisionComment).toContain("Chilled water");

  // Accepted output is closed until someone starts a new revision, and the
  // accepted one stays inspectable as superseded after the next acceptance.
  await expect(submit(f, layout, "Rev C", 2)).rejects.toThrow(
    "DELIVERABLE_COMPLETED",
  );
  await f.engineer.mutation(api.projectReview.startRevision, {
    ...scope(f),
    deliverableId: layout,
    reason: "Client change",
  });
  const third = await submit(f, layout, "Rev C", 2);
  await accept(f, third);
  const after = await f.engineer.query(api.projectReview.forDeliverable, {
    ...scope(f),
    deliverableId: layout,
  });
  expect(after.submissions.map((s) => [s.revisionLabel, s.status])).toEqual([
    ["Rev C", "accepted"],
    ["Rev B", "superseded"],
    ["Rev A", "returned"],
  ]);
});

test("submitting needs a reviewer and the submitter's own access", async () => {
  const f = await fixture();
  const stageId = await f.engineer.mutation(api.projectDelivery.addStage, {
    ...scope(f),
    name: "Concept",
  });
  const id = await f.engineer.mutation(api.projectImpact.createDeliverable, {
    ...scope(f),
    title: "No reviewer",
    stageId,
    ownerSubject: "engineer",
  });
  await expect(submit(f, id, "A", 0)).rejects.toThrow("NO_REVIEWER");
  await expect(
    f.foreign.mutation(api.projectReview.submit, {
      ...scope(f),
      deliverableId: id,
      revisionLabel: "A",
      documentRef: "x",
      expectedSeq: 0,
    }),
  ).rejects.toThrow("FORBIDDEN");
});

test("dependencies refuse loops; blockers need a resolution", async () => {
  const f = await fixture();
  const { layout, schedule } = await staged(f);
  const third = await f.engineer.mutation(api.projectImpact.createDeliverable, {
    ...scope(f),
    title: "Specs",
  });
  const dep = (a: typeof layout, b: typeof layout) =>
    f.engineer.mutation(api.projectReview.addDependency, {
      ...scope(f),
      deliverableId: a,
      dependsOnId: b,
    });
  await dep(layout, schedule);
  await dep(schedule, third);
  await expect(dep(third, layout)).rejects.toThrow("DEPENDENCY_CYCLE");
  await expect(dep(layout, layout)).rejects.toThrow("DEPENDENCY_CYCLE");
  await dep(layout, schedule); // repeating is harmless
  const view = await f.engineer.query(api.projectReview.forDeliverable, {
    ...scope(f),
    deliverableId: layout,
  });
  expect(view.dependencies).toHaveLength(1);

  const blocker = await f.engineer.mutation(api.projectReview.raiseBlocker, {
    ...scope(f),
    deliverableId: layout,
    description: "Waiting on vendor data",
  });
  await expect(
    f.engineer.mutation(api.projectReview.resolveBlocker, {
      ...scope(f),
      blockerId: blocker,
      resolution: " ",
    }),
  ).rejects.toThrow("INVALID_DETAILS");
  await f.engineer.mutation(api.projectReview.resolveBlocker, {
    ...scope(f),
    blockerId: blocker,
    resolution: "Vendor data received",
  });
});

test("readiness is never green without accepted required work and nothing open", async () => {
  const f = await fixture();
  // A stage with nothing required is not configured, not ready.
  const empty = await f.engineer.mutation(api.projectDelivery.addStage, {
    ...scope(f),
    name: "Empty",
  });
  const { stageId, layout, schedule } = await staged(f);
  let data = await readiness(f);
  expect(data.note).toContain("does not replace professional");
  expect(data.stages.find((s) => s.stageId === empty)!.state).toBe(
    "not_configured",
  );
  const state = () =>
    readiness(f).then((r) => r.stages.find((s) => s.stageId === stageId)!);
  expect(await state()).toMatchObject({
    state: "incomplete",
    requiredCount: 2,
    acceptedCount: 0,
  });

  // Overdue.
  await f.engineer.mutation(api.projectDelivery.assign, {
    ...scope(f),
    deliverableId: layout,
    dueDate: "2026-11-01",
  });
  expect((await state()).state).toBe("overdue");

  // Accept layout; schedule still pending.
  await accept(f, await submit(f, layout, "A", 0));
  expect(await state()).toMatchObject({
    state: "incomplete",
    acceptedCount: 1,
  });

  // A dependency and a blocker block the stage even when output is accepted.
  await f.engineer.mutation(api.projectReview.addDependency, {
    ...scope(f),
    deliverableId: schedule,
    dependsOnId: layout,
  });
  const blocker = await f.engineer.mutation(api.projectReview.raiseBlocker, {
    ...scope(f),
    deliverableId: schedule,
    description: "RFI 12 open",
  });
  await accept(f, await submit(f, schedule, "A", 0));
  let current = await state();
  expect(current.state).toBe("blocked");
  expect(
    current.deliverables.find((d) => d.deliverableId === schedule)!.reasons,
  ).toEqual([{ kind: "blocker", text: "Blocker: RFI 12 open" }]);
  await f.engineer.mutation(api.projectReview.resolveBlocker, {
    ...scope(f),
    blockerId: blocker,
    resolution: "Answered",
  });

  // An unanswered change impact keeps the stage from going green.
  const change = await approvedChange(f, 20, "c1");
  await f.engineer.mutation(api.projectImpact.suggestImpacts, {
    ...scope(f),
    proposalId: change,
  });
  current = await state();
  expect(current.state).toBe("blocked");
  expect(
    current.deliverables.flatMap((d) => d.reasons.map((r) => r.kind)),
  ).toEqual(["impact", "impact"]);
  const links = (
    await f.engineer.query(api.projectImpact.forChange, {
      ...scope(f),
      proposalId: change,
    })
  ).links;
  for (const link of links)
    await f.engineer.mutation(api.projectImpact.recordDisposition, {
      ...scope(f),
      linkId: link._id,
      disposition: "not_affected",
      reason: "Layout unaffected by load change",
    });
  expect(await state()).toMatchObject({ state: "ready", acceptedCount: 2 });

  // Starting a new revision takes it off green; optional work is ignored.
  await f.engineer.mutation(api.projectReview.startRevision, {
    ...scope(f),
    deliverableId: layout,
    reason: "Client change",
  });
  expect((await state()).state).not.toBe("ready");
  await f.engineer.mutation(api.projectReview.setRequired, {
    ...scope(f),
    deliverableId: layout,
    required: false,
  });
  // Schedule still waits on the layout it depends on, even though optional.
  expect((await state()).state).toBe("blocked");
  await f.engineer.mutation(api.projectReview.removeDependency, {
    ...scope(f),
    deliverableId: schedule,
    dependsOnId: layout,
  });
  expect(await state()).toMatchObject({
    state: "ready",
    requiredCount: 1,
    optionalCount: 1,
  });
  await expect(
    f.peer.query(api.projectReview.readiness, { ...scope(f), today: TODAY }),
  ).rejects.toThrow("FORBIDDEN");
});

test("a revision can carry an uploaded file, and anyone on the project can comment", async () => {
  const f = await fixture();
  const { layout } = await staged(f);
  // Only someone who may submit gets an upload URL.
  await expect(
    f.peer.mutation(api.projectReview.generateUploadUrl, {
      ...scope(f),
      deliverableId: layout,
    }),
  ).rejects.toThrow();
  expect(
    await f.engineer.mutation(api.projectReview.generateUploadUrl, {
      ...scope(f),
      deliverableId: layout,
    }),
  ).toEqual(expect.any(String));
  const storageId = await f.t.run((ctx) =>
    ctx.storage.store(
      new Blob(["synthetic drawing"], { type: "application/pdf" }),
    ),
  );
  await expect(
    f.engineer.mutation(api.projectReview.submit, {
      ...scope(f),
      deliverableId: layout,
      revisionLabel: "Rev A",
      expectedSeq: 0,
    }),
  ).rejects.toThrow("DOCUMENT_REQUIRED");
  await f.engineer.mutation(api.projectReview.submit, {
    ...scope(f),
    deliverableId: layout,
    revisionLabel: "Rev A",
    file: { storageId, name: "M-101 layout.pdf" },
    expectedSeq: 0,
  });
  await f.checker.mutation(api.projectReview.addComment, {
    ...scope(f),
    deliverableId: layout,
    body: "Check the CRAC clearances on sheet 2.",
  });
  await expect(
    f.foreign.mutation(api.projectReview.addComment, {
      ...scope(f),
      deliverableId: layout,
      body: "Not my firm",
    }),
  ).rejects.toThrow();
  const view = await f.engineer.query(api.projectReview.forDeliverable, {
    ...scope(f),
    deliverableId: layout,
  });
  expect(view.submissions[0]).toMatchObject({
    revisionLabel: "Rev A",
    documentRef: "M-101 layout.pdf",
    fileName: "M-101 layout.pdf",
    fileUrl: expect.any(String),
  });
  expect(view.comments).toMatchObject([
    {
      body: "Check the CRAC clearances on sheet 2.",
      authorLabel: "Synthetic Checker",
    },
  ]);
  expect(view.events.map((event) => event.action)).toContain("submitted");
});
