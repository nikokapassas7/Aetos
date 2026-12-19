/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import { fixture, scope, type Fixture } from "./project-fixture";

// A project with one stage holding two deliverables owned by the
// engineer and reviewed by the checker.
async function staged(f: Fixture) {
  const stageId = await f.engineer.mutation(api.projectDelivery.addStage, {
    ...scope(f),
    name: "Design development",
  });
  const make = (title: string) =>
    f.engineer.mutation(api.projectDelivery.createDeliverable, {
      ...scope(f),
      title,
      stageId,
      ownerSubject: "engineer",
      reviewerSubject: "checker",
    });
  return {
    stageId,
    layout: await make("Layout"),
    schedule: await make("Schedule"),
  };
}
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
  const id = await f.engineer.mutation(api.projectDelivery.createDeliverable, {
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
