/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";
const modules = import.meta.glob("../../convex/**/*.{ts,js}");

// Synthetic firm: an owner and an admin (Enterprise, both on the project), two engineers and a named reviewer who
// is a Lead Engineer with no other tie to the project.
export async function fixture() {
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
      ["admin", "admin"],
      ["engineer", "engineer"],
      ["peer", "engineer"],
      ["checker", "lead_engineer"],
    ] as const)
      await ctx.db.insert("memberships", {
        firmId,
        subject,
        email: `${subject}@example.test`,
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
      name: "Synthetic DC",
      siteName: "Synthetic",
      createdBy: "engineer",
      createdAt: 1,
    });
    const equipmentId = await ctx.db.insert("projectEquipment", {
      firmId,
      projectId,
      equipmentTag: "CRAC-1",
      equipmentType: "CRAC",
      room: "Data Hall 1",
      createdBy: "engineer",
      createdAt: 1,
      updatedAt: 1,
    });
    // Enterprise members edit only projects they are on (2026-11-11). The
    // owner and admin here are on this project; read-only cases are covered
    // in segments.test.ts.
    for (const subject of ["owner", "admin"])
      await ctx.db.insert("projectMembers", {
        firmId,
        projectId,
        subject,
        active: true,
        addedBy: "owner",
        addedAt: 1,
      });
    return { firmId, projectId, equipmentId };
  });
  const f = {
    t,
    ...ids,
    owner: t.withIdentity({ subject: "owner", name: "Synthetic Owner" }),
    admin: t.withIdentity({ subject: "admin" }),
    engineer: t.withIdentity({ subject: "engineer", name: "Synthetic Eng" }),
    peer: t.withIdentity({ subject: "peer" }),
    checker: t.withIdentity({ subject: "checker", name: "Synthetic Checker" }),
    foreign: t.withIdentity({ subject: "foreign" }),
  };
  await f.owner.mutation(api.projectChanges.setReviewer, {
    firmId: f.firmId,
    projectId: f.projectId,
    subject: "checker",
    active: true,
  });
  return f;
}
export type Fixture = Awaited<ReturnType<typeof fixture>>;
export const scope = (f: Fixture) => ({
  firmId: f.firmId,
  projectId: f.projectId,
});

export async function verifiedSource(
  f: Fixture,
  revision = "B",
  sourceDate = "2026-10-20",
) {
  const sourceId = await f.engineer.mutation(
    api.projectSpecifications.addSource,
    {
      ...scope(f),
      title: "Synthetic CRAC selection",
      revision,
      sourceDate,
      citation: "Page 2, row CRAC-1",
    },
  );
  await f.checker.mutation(api.projectSpecifications.checkSource, {
    ...scope(f),
    sourceId,
    status: "available",
    reason: "Opened and read the selection",
  });
  return sourceId;
}

// Proposes a CRAC capacity and has the named reviewer approve it.
export async function approvedChange(
  f: Fixture,
  value: number,
  key: string,
  sourceId?: Awaited<ReturnType<typeof verifiedSource>>,
) {
  const source = sourceId ?? (await verifiedSource(f));
  const proposalId = await f.engineer.mutation(api.projectChanges.propose, {
    ...scope(f),
    equipmentId: f.equipmentId,
    kind: "specification",
    field: "Cooling capacity",
    value,
    valueType: "number",
    unit: "ton",
    sourceId: source,
    reason: `Selection at ${value} ton`,
    idempotencyKey: key,
  });
  await f.checker.mutation(api.projectChanges.decide, {
    ...scope(f),
    proposalId,
    action: "approve",
    reason: "Checked",
  });
  return proposalId;
}
