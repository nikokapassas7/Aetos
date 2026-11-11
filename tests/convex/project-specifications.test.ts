/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";
const modules = import.meta.glob("../../convex/**/*.{ts,js}");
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
      ["engineer", "engineer"],
      ["peer", "engineer"],
    ] as const)
      await ctx.db.insert("memberships", {
        firmId,
        subject,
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
      name: "Synthetic",
      siteName: "Synthetic",
      createdBy: "engineer",
      createdAt: 1,
    });
    const otherProject = await ctx.db.insert("projects", {
      firmId,
      name: "Other",
      siteName: "Other",
      createdBy: "peer",
      createdAt: 1,
    });
    const equipmentId = await ctx.db.insert("projectEquipment", {
      firmId,
      projectId,
      equipmentType: "CRAC",
      createdBy: "engineer",
      createdAt: 1,
      updatedAt: 1,
    });
    // Technical approval authority belongs to a named project reviewer.
    await ctx.db.insert("projectReviewers", {
      firmId,
      projectId,
      subject: "owner",
      label: "Synthetic Owner",
      active: true,
      addedBy: "owner",
      addedAt: 1,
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
    return { firmId, projectId, equipmentId, otherProject };
  });
  return {
    t,
    ...ids,
    owner: t.withIdentity({ subject: "owner", name: "Synthetic Owner" }),
    engineer: t.withIdentity({ subject: "engineer" }),
    peer: t.withIdentity({ subject: "peer" }),
    foreign: t.withIdentity({ subject: "foreign" }),
  };
}
async function source(f: Awaited<ReturnType<typeof fixture>>) {
  const sourceId = await f.engineer.mutation(
    api.projectSpecifications.addSource,
    {
      firmId: f.firmId,
      projectId: f.projectId,
      title: "Synthetic selection",
      revision: "B",
      sourceDate: "2026-10-20",
      citation: "Page 2, row CRAC-1",
    },
  );
  await f.owner.mutation(api.projectSpecifications.checkSource, {
    firmId: f.firmId,
    projectId: f.projectId,
    sourceId,
    status: "available",
    reason: "Reviewed original selection",
  });
  return sourceId;
}
function scope(f: Awaited<ReturnType<typeof fixture>>) {
  return {
    firmId: f.firmId,
    projectId: f.projectId,
    equipmentId: f.equipmentId,
  };
}
test("drafts stay unverified and approval requires a source", async () => {
  const f = await fixture();
  const revisionId = await f.engineer.mutation(
    api.projectSpecifications.createDraft,
    {
      ...scope(f),
      field: "Cooling capacity",
      value: 20,
      valueType: "number",
      unit: "ton",
      reason: "Initial selection",
    },
  );
  await expect(
    f.owner.mutation(api.projectSpecifications.approve, {
      ...scope(f),
      revisionId,
      reason: "Reviewed",
    }),
  ).rejects.toThrow("SOURCE_REQUIRED");
  const data = await f.owner.query(api.projectSpecifications.get, {
    ...scope(f),
  });
  expect(data.revisions[0]).toMatchObject({
    status: "unverified",
    value: 20,
    unit: "ton",
  });
  expect(data.current).toEqual([]);
});
test("approved history is immutable and drafts never replace current", async () => {
  const f = await fixture();
  const sourceId = await source(f);
  const first = await f.engineer.mutation(
    api.projectSpecifications.createDraft,
    {
      ...scope(f),
      field: "Cooling capacity",
      value: 20,
      valueType: "number",
      unit: "ton",
      sourceId,
      reason: "Initial selection",
    },
  );
  const approvalId = await f.owner.mutation(api.projectSpecifications.approve, {
    ...scope(f),
    revisionId: first,
    reason: "Checked selection B",
  });
  const second = await f.engineer.mutation(
    api.projectSpecifications.createDraft,
    {
      ...scope(f),
      field: "Cooling capacity",
      value: 22,
      valueType: "number",
      unit: "ton",
      sourceId,
      reason: "Revised duty",
    },
  );
  let data = await f.owner.query(api.projectSpecifications.get, scope(f));
  expect(data.current[0].value).toBe(20);
  expect(data.revisions.find((r) => r._id === second)?.status).toBe("proposed");
  await f.owner.mutation(api.projectSpecifications.approve, {
    ...scope(f),
    revisionId: second,
    expectedApprovalId: approvalId,
    reason: "Reviewed revised duty",
  });
  data = await f.owner.query(api.projectSpecifications.get, scope(f));
  expect(data.current[0]).toMatchObject({ value: 22, status: "current" });
  expect(data.revisions.find((r) => r._id === first)).toMatchObject({
    value: 20,
    status: "superseded",
    source: { revision: "B", citation: "Page 2, row CRAC-1" },
  });
  expect(
    data.revisions.find((r) => r._id === first)?.approval?.reviewedBy,
  ).toBe("owner");
  expect(data.current[0].approval?.reviewedAt).toBeGreaterThan(0);
  expect(data.current[0].approval?.reviewedByLabel).toBe("Synthetic Owner");
});
test("review permission, stale approval conflicts, and source status fail closed", async () => {
  const f = await fixture();
  const sourceId = await source(f);
  const revisionId = await f.engineer.mutation(
    api.projectSpecifications.createDraft,
    {
      ...scope(f),
      field: "Model",
      value: "CRA-20",
      valueType: "text",
      sourceId,
      reason: "Selection",
    },
  );
  await expect(
    f.engineer.mutation(api.projectSpecifications.approve, {
      ...scope(f),
      revisionId,
      reason: "Self review",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.engineer.mutation(api.projectSpecifications.checkSource, {
      firmId: f.firmId,
      projectId: f.projectId,
      sourceId,
      status: "available",
      reason: "Verified",
    }),
  ).rejects.toThrow("FORBIDDEN");
  const approvalId = await f.owner.mutation(api.projectSpecifications.approve, {
    ...scope(f),
    revisionId,
    reason: "Reviewed",
  });
  const next = await f.engineer.mutation(
    api.projectSpecifications.createDraft,
    {
      ...scope(f),
      field: "Model",
      value: "CRA-22",
      valueType: "text",
      sourceId,
      reason: "New selection",
    },
  );
  await expect(
    f.owner.mutation(api.projectSpecifications.approve, {
      ...scope(f),
      revisionId: next,
      reason: "Stale browser",
    }),
  ).rejects.toThrow("CONFLICT");
  await f.engineer.mutation(api.projectSpecifications.checkSource, {
    firmId: f.firmId,
    projectId: f.projectId,
    sourceId,
    status: "inaccessible",
    reason: "Source link no longer accessible",
  });
  await expect(
    f.owner.mutation(api.projectSpecifications.approve, {
      ...scope(f),
      revisionId: next,
      expectedApprovalId: approvalId,
      reason: "Reviewed",
    }),
  ).rejects.toThrow("SOURCE_NOT_VERIFIED");
  const data = await f.owner.query(api.projectSpecifications.get, scope(f));
  expect(data.current[0].source?.status).toBe("inaccessible");
  expect(data.current[0].sourceNeedsReview).toBe(true);
});
test("denies unauthenticated, other engineer, cross-firm and cross-project references", async () => {
  const f = await fixture();
  for (const client of [f.t, f.peer, f.foreign])
    await expect(
      client.query(api.projectSpecifications.get, scope(f)),
    ).rejects.toThrow();
  const sourceId = await f.owner.mutation(api.projectSpecifications.addSource, {
    firmId: f.firmId,
    projectId: f.otherProject,
    title: "Foreign project selection",
  });
  await expect(
    f.engineer.mutation(api.projectSpecifications.createDraft, {
      ...scope(f),
      field: "Model",
      value: "CRA",
      valueType: "text",
      sourceId,
      reason: "Wrong project",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.owner.query(api.projectSpecifications.get, {
      ...scope(f),
      projectId: f.otherProject,
    }),
  ).rejects.toThrow("FORBIDDEN");
});
test("validates type, units, URLs, citations and repeat approvals", async () => {
  const f = await fixture();
  await expect(
    f.engineer.mutation(api.projectSpecifications.addSource, {
      firmId: f.firmId,
      projectId: f.projectId,
      title: "Bad link",
      url: "javascript:alert(1)",
    }),
  ).rejects.toThrow("INVALID_SOURCE_URL");
  await expect(
    f.engineer.mutation(api.projectSpecifications.createDraft, {
      ...scope(f),
      field: "Duty",
      value: "twenty",
      valueType: "number",
      reason: "Invalid",
    }),
  ).rejects.toThrow("INVALID_VALUE_TYPE");
  await expect(
    f.engineer.mutation(api.projectSpecifications.createDraft, {
      ...scope(f),
      field: "Duty",
      value: 20,
      valueType: "number",
      reason: "Missing units",
    }),
  ).rejects.toThrow("UNIT_REQUIRED");
  await expect(
    f.engineer.mutation(api.projectSpecifications.createDraft, {
      ...scope(f),
      field: "Commissioning date",
      value: "2026-02-30",
      valueType: "date",
      reason: "Not a real day",
    }),
  ).rejects.toThrow("INVALID_VALUE_TYPE");
  await expect(
    f.engineer.mutation(api.projectSpecifications.createDraft, {
      ...scope(f),
      field: "Commissioning date",
      value: "2026-11-20",
      valueType: "date",
      reason: "Planned commissioning",
    }),
  ).resolves.toBeTruthy();
  const sourceId = await f.owner.mutation(api.projectSpecifications.addSource, {
    firmId: f.firmId,
    projectId: f.projectId,
    title: "Incomplete source",
  });
  await f.owner.mutation(api.projectSpecifications.checkSource, {
    firmId: f.firmId,
    projectId: f.projectId,
    sourceId,
    status: "available",
    reason: "Checked",
  });
  const revisionId = await f.engineer.mutation(
    api.projectSpecifications.createDraft,
    {
      ...scope(f),
      field: "Model",
      value: "CRA",
      valueType: "text",
      sourceId,
      reason: "Selection",
    },
  );
  await expect(
    f.owner.mutation(api.projectSpecifications.approve, {
      ...scope(f),
      revisionId,
      reason: "Reviewed",
    }),
  ).rejects.toThrow("SOURCE_METADATA_REQUIRED");
});
