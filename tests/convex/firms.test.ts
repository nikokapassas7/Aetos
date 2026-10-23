/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

test("creates a firm workspace and owner membership for the signed-in user", async () => {
  const t = convexTest(schema, modules);
  const asOwner = t.withIdentity({ subject: "owner-subject" });

  const { firmId } = await asOwner.mutation(api.firms.createWorkspace, {
    name: "  Northline Engineering  ",
  });
  const workspace = await asOwner.query(api.firms.getMyWorkspace, {});

  expect(workspace).toMatchObject({
    firmId,
    name: "Northline Engineering",
    role: "owner",
  });
});

test("requires an authenticated identity to create a workspace", async () => {
  const t = convexTest(schema, modules);

  await expect(
    t.mutation(api.firms.createWorkspace, { name: "Northline Engineering" }),
  ).rejects.toThrow("UNAUTHENTICATED");
});

test("rejects invalid firm names and a second workspace claim", async () => {
  const t = convexTest(schema, modules);
  const asOwner = t.withIdentity({ subject: "owner-subject" });

  await expect(
    asOwner.mutation(api.firms.createWorkspace, { name: " " }),
  ).rejects.toThrow("INVALID_FIRM_NAME");

  await asOwner.mutation(api.firms.createWorkspace, {
    name: "Northline Engineering",
  });
  await expect(
    asOwner.mutation(api.firms.createWorkspace, { name: "Another Firm" }),
  ).rejects.toThrow("WORKSPACE_ALREADY_EXISTS");
});

test("lets the firm owner invite an engineer and list firm membership", async () => {
  const t = convexTest(schema, modules);
  const owner = t.withIdentity({ subject: "owner-subject" });
  const { firmId } = await owner.mutation(api.firms.createWorkspace, {
    name: "Northline Engineering",
  });

  await owner.mutation(api.firms.createInvitation, {
    firmId,
    email: "engineer@example.com",
    role: "engineer",
    token: "test-invitation-token-00000000000000000000000000000000",
  });

  const members = await owner.query(api.firms.listMembers, { firmId });
  expect(members.members).toEqual([
    expect.objectContaining({ subject: "owner-subject", role: "owner" }),
  ]);
  expect(members.invitations).toEqual([
    expect.objectContaining({
      email: "engineer@example.com",
      role: "engineer",
      status: "pending",
    }),
  ]);
});

test("accepts an invitation only for its firm and stops the member from reusing it", async () => {
  const t = convexTest(schema, modules);
  const owner = t.withIdentity({ subject: "owner-subject" });
  const { firmId } = await owner.mutation(api.firms.createWorkspace, {
    name: "Northline Engineering",
  });
  await owner.mutation(api.firms.createInvitation, {
    firmId,
    email: "engineer@example.com",
    role: "engineer",
    token: "test-invitation-token-00000000000000000000000000000000",
  });

  const engineer = t.withIdentity({ subject: "engineer-subject" });
  await engineer.mutation(api.firms.acceptInvitation, {
    token: "test-invitation-token-00000000000000000000000000000000",
  });
  await expect(
    engineer.mutation(api.firms.acceptInvitation, {
      token: "test-invitation-token-00000000000000000000000000000000",
    }),
  ).rejects.toThrow("INVITATION_NOT_PENDING");

  const members = await owner.query(api.firms.listMembers, { firmId });
  expect(members.members).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        subject: "engineer-subject",
        role: "engineer",
      }),
    ]),
  );
});

test("prevents engineers from managing firm members", async () => {
  const t = convexTest(schema, modules);
  const owner = t.withIdentity({ subject: "owner-subject" });
  const { firmId } = await owner.mutation(api.firms.createWorkspace, {
    name: "Northline Engineering",
  });
  const engineer = t.withIdentity({ subject: "engineer-subject" });
  await t.run(async (ctx) => {
    await ctx.db.insert("memberships", {
      firmId,
      subject: "engineer-subject",
      role: "engineer",
      status: "active",
      createdAt: 1,
    });
  });

  await expect(
    engineer.query(api.firms.listMembers, { firmId }),
  ).rejects.toThrow("FORBIDDEN");
});

test("lets administrators invite engineers but not grant administrator access", async () => {
  const t = convexTest(schema, modules);
  const { firmId } = await t.run(async (ctx) => {
    const firmId = await ctx.db.insert("firms", {
      name: "Synthetic Firm",
      ownerSubject: "owner-subject",
      createdAt: 1,
    });
    await ctx.db.insert("memberships", {
      firmId,
      subject: "admin-subject",
      role: "admin",
      status: "active",
      createdAt: 1,
    });
    return { firmId };
  });
  const admin = t.withIdentity({ subject: "admin-subject" });

  await admin.mutation(api.firms.createInvitation, {
    firmId,
    email: "engineer@example.com",
    role: "engineer",
    token: "test-invitation-token-00000000000000000000000000000000",
  });
  await expect(
    admin.mutation(api.firms.createInvitation, {
      firmId,
      email: "manager@example.com",
      role: "admin",
      token: "test-second-invitation-token-0000000000000000000000000000",
    }),
  ).rejects.toThrow("FORBIDDEN");
});

test("prevents removing or demoting the last firm owner", async () => {
  const t = convexTest(schema, modules);
  const owner = t.withIdentity({ subject: "owner-subject" });
  const { firmId } = await owner.mutation(api.firms.createWorkspace, {
    name: "Northline Engineering",
  });
  const members = await owner.query(api.firms.listMembers, { firmId });
  const ownerMembership = members.members[0];

  await expect(
    owner.mutation(api.firms.updateMember, {
      firmId,
      membershipId: ownerMembership._id,
      role: "engineer",
    }),
  ).rejects.toThrow("LAST_OWNER_REQUIRED");
  await expect(
    owner.mutation(api.firms.updateMember, {
      firmId,
      membershipId: ownerMembership._id,
      status: "inactive",
    }),
  ).rejects.toThrow("LAST_OWNER_REQUIRED");
});

test("lets the owner change and deactivate an invited engineer", async () => {
  const t = convexTest(schema, modules);
  const owner = t.withIdentity({ subject: "owner-subject" });
  const { firmId } = await owner.mutation(api.firms.createWorkspace, {
    name: "Northline Engineering",
  });
  await owner.mutation(api.firms.createInvitation, {
    firmId,
    email: "engineer@example.com",
    role: "engineer",
    token: "test-invitation-token-00000000000000000000000000000000",
  });
  const { firmId: joinedFirmId } = await t
    .withIdentity({ subject: "engineer-subject" })
    .mutation(api.firms.acceptInvitation, {
      token: "test-invitation-token-00000000000000000000000000000000",
    });
  const members = await owner.query(api.firms.listMembers, { firmId });
  const engineer = members.members.find(
    (member) => member.subject === "engineer-subject",
  );
  expect(joinedFirmId).toBe(firmId);
  expect(engineer).toBeDefined();

  await owner.mutation(api.firms.updateMember, {
    firmId,
    membershipId: engineer!._id,
    role: "admin",
  });
  await owner.mutation(api.firms.updateMember, {
    firmId,
    membershipId: engineer!._id,
    status: "inactive",
  });

  await expect(
    t
      .withIdentity({ subject: "engineer-subject" })
      .query(api.firms.listMembers, { firmId }),
  ).rejects.toThrow("FORBIDDEN");
});

test("cancels a pending invitation so its link cannot add a member", async () => {
  const t = convexTest(schema, modules);
  const owner = t.withIdentity({ subject: "owner-subject" });
  const { firmId } = await owner.mutation(api.firms.createWorkspace, {
    name: "Northline Engineering",
  });
  await owner.mutation(api.firms.createInvitation, {
    firmId,
    email: "engineer@example.com",
    role: "engineer",
    token: "test-invitation-token-00000000000000000000000000000000",
  });
  const members = await owner.query(api.firms.listMembers, { firmId });
  const invitation = members.invitations[0];
  await owner.mutation(api.firms.cancelInvitation, {
    firmId,
    invitationId: invitation._id,
  });

  await expect(
    t
      .withIdentity({ subject: "engineer-subject" })
      .mutation(api.firms.acceptInvitation, {
        token: "test-invitation-token-00000000000000000000000000000000",
      }),
  ).rejects.toThrow("INVITATION_NOT_PENDING");
  expect(
    (await owner.query(api.firms.listMembers, { firmId })).invitations,
  ).toEqual([]);
});
