/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import { fixture as baseFixture, verifiedSource } from "./project-fixture";

// Before a baseline (decision 21), anyone who can edit the project sets
// specification values directly. After it, values change only through review.
async function fixture({ baselined = false } = {}) {
  const f = await baseFixture({ baselined });
  const otherProject = await f.t.run((ctx) =>
    ctx.db.insert("projects", {
      firmId: f.firmId,
      name: "Other",
      siteName: "Other",
      createdBy: "peer",
      createdAt: 1,
    }),
  );
  return { ...f, otherProject };
}
type Fixture = Awaited<ReturnType<typeof fixture>>;
function scope(f: Fixture) {
  return {
    firmId: f.firmId,
    projectId: f.projectId,
    equipmentId: f.equipmentId,
  };
}

test("before the baseline a value is set directly, with or without a source", async () => {
  const f = await fixture();
  await f.engineer.mutation(api.projectSpecifications.setValue, {
    ...scope(f),
    field: "Cooling capacity",
    value: 20,
    valueType: "number",
    unit: "ton",
  });
  const data = await f.owner.query(api.projectSpecifications.get, scope(f));
  expect(data.baselined).toBe(false);
  expect(data.current[0]).toMatchObject({
    field: "cooling capacity",
    value: 20,
    unit: "ton",
    status: "current",
    reason: "Set before baseline.",
    sourceNeedsReview: true,
  });
  expect(data.current[0].approval?.reviewedBy).toBe("engineer");
  const events = await f.t.run((ctx) =>
    ctx.db.query("projectEquipmentEvents").collect(),
  );
  expect(events.at(-1)).toMatchObject({
    action: "value_set",
    actor: "engineer",
  });
});

test("a new value supersedes the old one, which stays in history", async () => {
  const f = await fixture();
  const sourceId = await verifiedSource(f);
  const first = await f.engineer.mutation(api.projectSpecifications.setValue, {
    ...scope(f),
    field: "Cooling capacity",
    value: 20,
    valueType: "number",
    unit: "ton",
    sourceId,
  });
  await f.checker.mutation(api.projectSpecifications.setValue, {
    ...scope(f),
    field: "Cooling capacity",
    value: 22,
    valueType: "number",
    unit: "ton",
    sourceId,
    reason: "Revised duty",
  });
  const data = await f.owner.query(api.projectSpecifications.get, scope(f));
  expect(data.current).toHaveLength(1);
  expect(data.current[0]).toMatchObject({
    value: 22,
    status: "current",
    sourceNeedsReview: false,
  });
  expect(data.current[0].approval?.reviewedByLabel).toBe("Synthetic Checker");
  expect(data.revisions.find((r) => r._id === first)).toMatchObject({
    value: 20,
    status: "superseded",
    source: { revision: "B", citation: "Page 2, row CRAC-1" },
  });
  expect(data.current[0].approval?.previousApprovalId).toBe(
    data.revisions.find((r) => r._id === first)?.approval?._id,
  );
});

test("after the baseline a direct value is refused; a newer source revision needs a re-check", async () => {
  const f = await fixture({ baselined: true });
  const sourceId = await verifiedSource(f, "B", "2026-10-20");
  await expect(
    f.checker.mutation(api.projectSpecifications.setValue, {
      ...scope(f),
      field: "Model",
      value: "CRA-20",
      valueType: "text",
      sourceId,
    }),
  ).rejects.toThrow("REVIEW_REQUIRED");
  const proposalId = await f.engineer.mutation(api.projectChanges.propose, {
    ...scope(f),
    kind: "specification",
    field: "Model",
    value: "CRA-20",
    valueType: "text",
    sourceId,
    reason: "Selection",
    idempotencyKey: "model",
  });
  await f.checker.mutation(api.projectChanges.decide, {
    firmId: f.firmId,
    projectId: f.projectId,
    proposalId,
    action: "approve",
    reason: "Checked",
  });
  let data = await f.owner.query(api.projectSpecifications.get, scope(f));
  expect(data.baselined).toBe(true);
  expect(data.current[0]).toMatchObject({
    value: "CRA-20",
    sourceNeedsReview: false,
  });
  await f.engineer.mutation(api.projectSpecifications.addSource, {
    firmId: f.firmId,
    projectId: f.projectId,
    title: "Synthetic CRAC selection",
    revision: "C",
    sourceDate: "2026-11-02",
  });
  data = await f.owner.query(api.projectSpecifications.get, scope(f));
  expect(data.current[0].sourceNeedsReview).toBe(true);
  expect(data.current[0].source?.newerRevision).toBe(true);
});

test("denies unauthenticated, other engineer, cross-firm and cross-project references", async () => {
  const f = await fixture();
  for (const client of [f.t, f.peer, f.foreign])
    await expect(
      client.query(api.projectSpecifications.get, scope(f)),
    ).rejects.toThrow();
  await expect(
    f.peer.mutation(api.projectSpecifications.setValue, {
      ...scope(f),
      field: "Model",
      value: "CRA",
      valueType: "text",
    }),
  ).rejects.toThrow("FORBIDDEN");
  const sourceId = await f.t.run((ctx) =>
    ctx.db.insert("projectSources", {
      firmId: f.firmId,
      projectId: f.otherProject,
      title: "Foreign project selection",
      createdBy: "peer",
      createdAt: 1,
    }),
  );
  await expect(
    f.engineer.mutation(api.projectSpecifications.setValue, {
      ...scope(f),
      field: "Model",
      value: "CRA",
      valueType: "text",
      sourceId,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.owner.query(api.projectSpecifications.get, {
      ...scope(f),
      projectId: f.otherProject,
    }),
  ).rejects.toThrow("FORBIDDEN");
});

test("validates type, units, dates and URLs", async () => {
  const f = await fixture();
  await expect(
    f.engineer.mutation(api.projectSpecifications.addSource, {
      firmId: f.firmId,
      projectId: f.projectId,
      title: "Bad link",
      url: "javascript:alert(1)",
    }),
  ).rejects.toThrow("INVALID_SOURCE_URL");
  const set = (
    field: string,
    value: string | number,
    valueType: "number" | "date",
    unit?: string,
  ) =>
    f.engineer.mutation(api.projectSpecifications.setValue, {
      ...scope(f),
      field,
      value,
      valueType,
      unit,
    });
  await expect(set("Duty", "twenty", "number", "ton")).rejects.toThrow(
    "INVALID_VALUE_TYPE",
  );
  await expect(set("Duty", 20, "number")).rejects.toThrow("UNIT_REQUIRED");
  await expect(set("Commissioning date", "2026-02-30", "date")).rejects.toThrow(
    "INVALID_VALUE_TYPE",
  );
  await expect(
    set("Commissioning date", "2026-11-20", "date"),
  ).resolves.toBeTruthy();
});
