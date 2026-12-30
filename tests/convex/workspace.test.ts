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

  // A Lead Engineer on the project sees it in the project list.
  const listed = await f.checker.query(api.projects.listProjects, {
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
});

test("Home works out project health from milestones and deliverables", async () => {
  const f = await fixture();
  const { t, firmId, projectId } = f;
  const health = async () =>
    (await f.checker.query(api.workspace.overview, { firmId, today }))
      .projects[0];

  // The fixture project has equipment, so it has started.
  expect((await health()).health).toBe("on_track");

  const add = (date: string, status: "planned" | "done") =>
    t.run((ctx) =>
      ctx.db.insert("projectMilestones", {
        firmId,
        projectId,
        kind: "permit",
        title: `Permit ${date}`,
        date,
        status,
        createdBy: "seed",
        createdAt: 0,
        updatedAt: 0,
      }),
    );
  await add("2026-12-01", "planned");
  let row = await health();
  expect(row.health).toBe("on_track");
  expect(row.nextMilestone).toEqual({
    title: "Permit 2026-12-01",
    date: "2026-12-01",
  });

  // A planned milestone whose date has passed puts the project at risk and
  // shows first as the next thing to do.
  await add("2026-11-01", "planned");
  row = await health();
  expect(row.health).toBe("at_risk");
  expect(row.missedMilestones).toBe(1);
  expect(row.nextMilestone?.date).toBe("2026-11-01");

  await t.run((ctx) => ctx.db.patch(projectId, { status: "on_hold" }));
  expect((await health()).health).toBe("paused");
});
