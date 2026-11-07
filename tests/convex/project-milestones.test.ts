/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import { fixture, scope } from "./project-fixture";

test("milestones are created, listed by date and kept in history", async () => {
  const f = await fixture();
  const tender = await f.admin.mutation(api.projectMilestones.create, {
    ...scope(f),
    kind: "tender",
    title: "Tender issue",
    date: "2026-12-15",
  });
  await f.admin.mutation(api.projectMilestones.create, {
    ...scope(f),
    kind: "permit",
    title: "Building permit submission",
    date: "2026-11-20",
  });
  const data = await f.engineer.query(api.projectMilestones.list, scope(f));
  expect(data.milestones.map((m) => m.title)).toEqual([
    "Building permit submission",
    "Tender issue",
  ]);

  // Moving a date needs a reason, and the slip stays visible.
  await expect(
    f.admin.mutation(api.projectMilestones.update, {
      ...scope(f),
      milestoneId: tender,
      date: "2027-01-10",
    }),
  ).rejects.toThrow("REASON_REQUIRED");
  await f.admin.mutation(api.projectMilestones.update, {
    ...scope(f),
    milestoneId: tender,
    date: "2027-01-10",
    reason: "Client review ran late",
  });
  const history = await f.engineer.query(api.projectMilestones.history, {
    ...scope(f),
    milestoneId: tender,
  });
  expect(history.map((e) => e.action)).toEqual(["date_changed", "created"]);
  expect(history[0]).toMatchObject({
    from: "2026-12-15",
    to: "2027-01-10",
    reason: "Client review ran late",
  });
  const after = await f.engineer.query(api.projectMilestones.list, scope(f));
  expect(after.milestones.find((m) => m._id === tender)?.dateMoves).toBe(1);
});

test("milestones can be marked done, reopened or cancelled with a reason", async () => {
  const f = await fixture();
  const id = await f.admin.mutation(api.projectMilestones.create, {
    ...scope(f),
    kind: "ifc",
    title: "Issue for construction",
    date: "2026-12-01",
  });
  await f.admin.mutation(api.projectMilestones.setStatus, {
    ...scope(f),
    milestoneId: id,
    status: "done",
    doneDate: "2026-11-30",
  });
  let data = await f.engineer.query(api.projectMilestones.list, scope(f));
  expect(data.milestones[0]).toMatchObject({
    status: "done",
    doneDate: "2026-11-30",
  });
  await f.admin.mutation(api.projectMilestones.setStatus, {
    ...scope(f),
    milestoneId: id,
    status: "planned",
  });
  data = await f.engineer.query(api.projectMilestones.list, scope(f));
  expect(data.milestones[0]).toMatchObject({ status: "planned" });
  expect(data.milestones[0].doneDate).toBeUndefined();
  await expect(
    f.admin.mutation(api.projectMilestones.setStatus, {
      ...scope(f),
      milestoneId: id,
      status: "cancelled",
    }),
  ).rejects.toThrow("REASON_REQUIRED");
  await f.admin.mutation(api.projectMilestones.setStatus, {
    ...scope(f),
    milestoneId: id,
    status: "cancelled",
    reason: "Merged into the tender set",
  });
  data = await f.engineer.query(api.projectMilestones.list, scope(f));
  expect(data.milestones).toHaveLength(0);
});

test("milestone input is validated and scoped to the project and firm", async () => {
  const f = await fixture();
  await expect(
    f.admin.mutation(api.projectMilestones.create, {
      ...scope(f),
      kind: "permit",
      title: "  ",
      date: "2026-11-20",
    }),
  ).rejects.toThrow("INVALID_DETAILS");
  await expect(
    f.admin.mutation(api.projectMilestones.create, {
      ...scope(f),
      kind: "permit",
      title: "Permit",
      date: "next week",
    }),
  ).rejects.toThrow("INVALID_DETAILS");
  const id = await f.admin.mutation(api.projectMilestones.create, {
    ...scope(f),
    kind: "permit",
    title: "Permit",
    date: "2026-11-20",
  });
  await expect(
    f.foreign.query(api.projectMilestones.list, scope(f)),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.foreign.mutation(api.projectMilestones.update, {
      ...scope(f),
      milestoneId: id,
      title: "Hijack",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.engineer.mutation(api.projectMilestones.update, {
      ...scope(f),
      milestoneId: id,
      title: "Not mine",
    }),
  ).rejects.toThrow("FORBIDDEN");
});

test("a planned site visit date appears with the milestones", async () => {
  const f = await fixture();
  const { visitId } = await f.engineer.mutation(api.preparation.createVisit, {
    firmId: f.firmId,
    projectId: f.projectId,
    title: "Existing plant survey",
  });
  await f.engineer.mutation(api.projectMilestones.setVisitDate, {
    ...scope(f),
    visitId,
    plannedDate: "2026-11-18",
  });
  let data = await f.engineer.query(api.projectMilestones.list, scope(f));
  expect(data.visits).toEqual([
    { _id: visitId, title: "Existing plant survey", plannedDate: "2026-11-18" },
  ]);
  await f.engineer.mutation(api.projectMilestones.setVisitDate, {
    ...scope(f),
    visitId,
    plannedDate: null,
  });
  data = await f.engineer.query(api.projectMilestones.list, scope(f));
  expect(data.visits).toEqual([]);
});

test("only project leaders set milestones, and custom types are remembered", async () => {
  const f = await fixture();
  await expect(
    f.engineer.mutation(api.projectMilestones.create, {
      ...scope(f),
      kind: "permit",
      title: "Permit",
      date: "2026-11-20",
    }),
  ).rejects.toThrow("FORBIDDEN");
  const id = await f.owner.mutation(api.projectMilestones.create, {
    ...scope(f),
    kind: "custom",
    customLabel: "Fire authority review",
    title: "Fire authority sign-off",
    date: "2026-12-02",
  });
  await expect(
    f.owner.mutation(api.projectMilestones.create, {
      ...scope(f),
      kind: "custom",
      title: "No type name",
      date: "2026-12-02",
    }),
  ).rejects.toThrow("INVALID_DETAILS");
  // The same name in other letters reuses the stored type.
  await f.owner.mutation(api.projectMilestones.create, {
    ...scope(f),
    kind: "custom",
    customLabel: "fire authority REVIEW",
    title: "Second fire review",
    date: "2026-12-20",
  });
  const asEngineer = await f.engineer.query(
    api.projectMilestones.list,
    scope(f),
  );
  expect(asEngineer.canManage).toBe(false);
  expect(asEngineer.customTypes).toEqual(["Fire authority review"]);
  expect(asEngineer.milestones.map((m) => m.customLabel)).toEqual([
    "Fire authority review",
    "Fire authority review",
  ]);
  expect(id).toBeTruthy();
  const asAdmin = await f.admin.query(api.projectMilestones.list, scope(f));
  expect(asAdmin.canManage).toBe(true);
});
