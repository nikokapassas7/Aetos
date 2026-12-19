/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

async function fixture() {
  const t = convexTest(schema, modules);
  const { firmId, otherFirmId, projectId, otherProjectId } = await t.run(
    async (ctx) => {
      const firmId = await ctx.db.insert("firms", {
        name: "Synthetic Engineering",
        ownerSubject: "owner",
        createdAt: 1,
      });
      const otherFirmId = await ctx.db.insert("firms", {
        name: "Other Synthetic Firm",
        ownerSubject: "other-owner",
        createdAt: 1,
      });
      for (const [subject, role] of [
        ["owner", "owner"],
        ["admin", "admin"],
        ["engineer", "engineer"],
        ["peer", "engineer"],
      ] as const) {
        await ctx.db.insert("memberships", {
          firmId,
          subject,
          role,
          status: "active",
          createdAt: 1,
        });
      }
      await ctx.db.insert("memberships", {
        firmId: otherFirmId,
        subject: "foreign-engineer",
        role: "engineer",
        status: "active",
        createdAt: 1,
      });
      const projectId = await ctx.db.insert("projects", {
        firmId,
        name: "Synthetic Project",
        siteName: "Synthetic Site",
        createdBy: "engineer",
        createdAt: 1,
      });
      const otherProjectId = await ctx.db.insert("projects", {
        firmId: otherFirmId,
        name: "Foreign Project",
        siteName: "Foreign Site",
        createdBy: "foreign-engineer",
        createdAt: 1,
      });
      return { firmId, otherFirmId, projectId, otherProjectId };
    },
  );
  return {
    t,
    firmId,
    otherFirmId,
    projectId,
    otherProjectId,
    owner: t.withIdentity({ subject: "owner" }),
    admin: t.withIdentity({ subject: "admin" }),
    engineer: t.withIdentity({ subject: "engineer" }),
    peer: t.withIdentity({ subject: "peer" }),
    foreign: t.withIdentity({ subject: "foreign-engineer" }),
  };
}

test("project creator creates an equipment record", async () => {
  const { t, engineer, firmId, projectId } = await fixture();
  const created = await engineer.mutation(api.projectRegister.create, {
    firmId,
    projectId,
    equipmentTag: "",
    discipline: "Mechanical",
    equipmentType: "CRAC unit",
    room: "Data Hall 1",
    system: "Cooling",
  });

  expect(created).toMatchObject({ incomplete: false });
  const records = await engineer.query(api.projectRegister.list, {
    firmId,
    projectId,
  });
  expect(records).toHaveLength(1);
  expect(records[0]).toMatchObject({
    discipline: "Mechanical",
    equipmentType: "CRAC unit",
    room: "Data Hall 1",
    system: "Cooling",
    createdBy: "engineer",
    incomplete: false,
    missingFields: [],
  });
  const events = await t.run((ctx) =>
    ctx.db
      .query("projectEquipmentEvents")
      .withIndex("by_project_and_equipment", (q) =>
        q.eq("projectId", projectId).eq("equipmentId", created.equipmentId),
      )
      .collect(),
  );
  expect(events).toMatchObject([
    expect.objectContaining({
      action: "created",
      actor: "engineer",
      firmId,
      projectId,
      equipmentId: created.equipmentId,
    }),
  ]);
  expect(events[0]?.occurredAt).toBeGreaterThan(0);
});

test("incomplete records stay visibly incomplete and blank records are rejected", async () => {
  const { engineer, firmId, projectId } = await fixture();
  const created = await engineer.mutation(api.projectRegister.create, {
    firmId,
    projectId,
    equipmentType: "CRAC unit",
    room: "Electrical room",
  });
  expect(created.incomplete).toBe(true);
  await expect(
    engineer.query(api.projectRegister.list, { firmId, projectId }),
  ).resolves.toMatchObject([
    expect.objectContaining({
      incomplete: true,
      missingFields: expect.arrayContaining(["Discipline", "System"]),
    }),
  ]);
  await expect(
    engineer.mutation(api.projectRegister.create, { firmId, projectId }),
  ).rejects.toThrow("EQUIPMENT_DETAILS_REQUIRED");
  await expect(
    engineer.mutation(api.projectRegister.create, {
      firmId,
      projectId,
      room: "Electrical room",
    }),
  ).rejects.toThrow("EQUIPMENT_DETAILS_REQUIRED");
});

test("project creator can read and edit but another engineer cannot access it", async () => {
  const { engineer, peer, firmId, projectId } = await fixture();
  await engineer.mutation(api.projectRegister.create, {
    firmId,
    projectId,
    equipmentType: "Pump",
  });
  await expect(
    peer.query(api.projectRegister.list, { firmId, projectId }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    peer.mutation(api.projectRegister.create, {
      firmId,
      projectId,
      equipmentType: "Unauthorized pump",
    }),
  ).rejects.toThrow("FORBIDDEN");
});

test("firm administrators and owners can access project register across projects", async () => {
  const { admin, owner, firmId, projectId } = await fixture();
  await expect(
    admin.query(api.projectRegister.list, { firmId, projectId }),
  ).resolves.toEqual([]);
  await expect(
    owner.query(api.projectRegister.list, { firmId, projectId }),
  ).resolves.toEqual([]);
});

test("denies signed-out and cross-firm access without exposing records", async () => {
  const {
    t,
    engineer,
    foreign,
    firmId,
    otherFirmId,
    projectId,
    otherProjectId,
  } = await fixture();
  await engineer.mutation(api.projectRegister.create, {
    firmId,
    projectId,
    equipmentType: "Synthetic pump",
  });
  await expect(
    t.query(api.projectRegister.list, { firmId, projectId }),
  ).rejects.toThrow("UNAUTHENTICATED");
  await expect(
    foreign.query(api.projectRegister.list, { firmId, projectId }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    engineer.query(api.projectRegister.list, {
      firmId: otherFirmId,
      projectId,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    foreign.mutation(api.projectRegister.create, {
      firmId: otherFirmId,
      projectId: otherProjectId,
      equipmentType: "Foreign firm's equipment",
    }),
  ).resolves.toMatchObject({ incomplete: true });
  await expect(
    engineer.mutation(api.projectRegister.create, {
      firmId,
      projectId: otherProjectId,
      equipmentType: "Cross-linked equipment",
    }),
  ).rejects.toThrow("FORBIDDEN");
});

test("validates field lengths", async () => {
  const { engineer, firmId, projectId } = await fixture();
  await expect(
    engineer.mutation(api.projectRegister.create, {
      firmId,
      projectId,
      equipmentType: "x".repeat(121),
    }),
  ).rejects.toThrow("INVALID_EQUIPMENT_DETAILS");
});
