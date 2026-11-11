import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import { fixture, verifiedSource } from "./project-fixture";

const today = "2026-11-11";

test("Home lists only projects the person can open, with reviews for named reviewers", async () => {
  const f = await fixture();
  const { t, firmId, projectId, equipmentId } = f;
  await f.engineer.mutation(api.projectChanges.propose, {
    firmId,
    projectId,
    equipmentId,
    kind: "register",
    field: "room",
    value: "Data Hall 2",
    valueType: "text",
    sourceId: await verifiedSource(f),
    reason: "Moved on the latest layout.",
    idempotencyKey: "home-1",
  });

  const checker = await f.checker.query(api.workspace.overview, {
    firmId,
    today,
  });
  expect(checker.projects.map((p) => p._id)).toEqual([projectId]);
  expect(checker.projects[0].pendingChanges).toBe(1);
  expect(checker.reviews).toHaveLength(1);
  expect(checker.reviews[0].equipment).toBe("CRAC-1");

  // An engineer with no tie to the project sees nothing and no reviews.
  const peer = await f.peer.query(api.workspace.overview, {
    firmId,
    today,
  });
  expect(peer.projects).toEqual([]);
  expect(peer.reviews).toEqual([]);

  // The proposer is not a reviewer, so the proposal is not a review for them.
  const engineer = await f.engineer.query(api.workspace.overview, {
    firmId,
    today,
  });
  expect(engineer.reviews).toEqual([]);

  // Named reviewers also see the project in the classic project list.
  const listed = await f.checker.query(api.preparation.listProjects, {
    firmId,
  });
  expect(listed.map((p) => p._id)).toEqual([projectId]);

  await expect(
    f.foreign.query(api.workspace.overview, { firmId, today }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    t.query(api.workspace.overview, { firmId, today }),
  ).rejects.toThrow("UNAUTHENTICATED");
});

test("syncProfile shows colleagues a name instead of an email address", async () => {
  const f = await fixture();
  await f.checker.mutation(api.firms.syncProfile, {});
  const members = await f.owner.query(api.firms.listMembers, {
    firmId: f.firmId,
  });
  expect(members.members.find((m) => m.subject === "checker")?.name).toBe(
    "Synthetic Checker",
  );
  const queue = await f.owner.query(api.projectChanges.queue, {
    firmId: f.firmId,
    projectId: f.projectId,
  });
  expect(queue.reviewers.map((r) => r.label)).toContain("Synthetic Checker");
});
