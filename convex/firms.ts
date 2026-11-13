import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { isEnterprise, requireFirmRole, requireIdentity } from "./access";
import { inviteRoleValidator, roleValidator } from "./schema";

export const getMyWorkspace = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_subject", (index) => index.eq("subject", identity.subject))
      .filter((query) => query.eq(query.field("status"), "active"))
      .take(2);

    const membership = memberships[0];
    if (!membership) return null;

    const firm = await ctx.db.get(membership.firmId);
    if (!firm) return null;

    return {
      firmId: firm._id,
      name: firm.name,
      role: membership.role,
      segmentIds: membership.segmentIds ?? [],
    };
  },
});

export const createWorkspace = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    // The hosted demo holds only the synthetic company (convex/demo.ts).
    if (process.env.AETOS_DEMO === "1") throw new Error("DEMO_NO_NEW_FIRMS");
    const name = args.name.trim();
    if (name.length < 2 || name.length > 100) {
      throw new Error("INVALID_FIRM_NAME");
    }

    const existingMembership = await ctx.db
      .query("memberships")
      .withIndex("by_subject", (index) => index.eq("subject", identity.subject))
      .first();
    if (existingMembership) {
      throw new Error("WORKSPACE_ALREADY_EXISTS");
    }

    const createdAt = Date.now();
    const firmId = await ctx.db.insert("firms", {
      name,
      ownerSubject: identity.subject,
      createdAt,
    });
    await ctx.db.insert("memberships", {
      firmId,
      subject: identity.subject,
      email: identity.email,
      name: cleanName(identity.name),
      role: "owner",
      status: "active",
      createdAt,
    });

    return { firmId };
  },
});

export const listMembers = query({
  args: { firmId: v.id("firms") },
  handler: async (ctx, { firmId }) => {
    await requireFirmRole(ctx, firmId, ["owner", "admin"]);
    const [members, invitations] = await Promise.all([
      ctx.db
        .query("memberships")
        .withIndex("by_firm_and_subject", (index) => index.eq("firmId", firmId))
        .collect(),
      ctx.db
        .query("invitations")
        .withIndex("by_firm", (index) => index.eq("firmId", firmId))
        .collect(),
    ]);
    return {
      members: members.map(
        ({
          _id,
          subject,
          email,
          name,
          role,
          segmentIds,
          status,
          createdAt,
        }) => ({
          _id,
          subject,
          email,
          name,
          role,
          segmentIds: segmentIds ?? [],
          status,
          createdAt,
        }),
      ),
      invitations: invitations
        .filter((invitation) => invitation.status === "pending")
        .map(
          ({ _id, email, role, segmentIds, status, createdAt, expiresAt }) => ({
            _id,
            email,
            role,
            segmentIds: segmentIds ?? [],
            status,
            createdAt,
            expiresAt,
          }),
        ),
    };
  },
});

export const createInvitation = mutation({
  args: {
    firmId: v.id("firms"),
    email: v.string(),
    role: inviteRoleValidator,
    segmentIds: v.optional(v.array(v.id("segments"))),
    token: v.string(),
  },
  handler: async (ctx, { firmId, email, role, segmentIds, token }) => {
    const { identity, membership } = await requireFirmRole(ctx, firmId, [
      "owner",
      "admin",
    ]);
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new Error("INVALID_EMAIL");
    }
    if (token.length < 32 || token.length > 128) {
      throw new Error("INVALID_INVITATION_TOKEN");
    }
    if (role === "admin" && membership.role !== "owner") {
      throw new Error("FORBIDDEN");
    }
    const duplicate = await ctx.db
      .query("invitations")
      .withIndex("by_firm_and_email", (index) =>
        index.eq("firmId", firmId).eq("email", normalizedEmail),
      )
      .filter((filter) => filter.eq(filter.field("status"), "pending"))
      .first();
    if (duplicate) throw new Error("INVITATION_ALREADY_PENDING");
    const segments = await cleanSegments(ctx, firmId, segmentIds);

    const createdAt = Date.now();
    return await ctx.db.insert("invitations", {
      firmId,
      email: normalizedEmail,
      role,
      segmentIds: segments.length ? segments : undefined,
      token,
      status: "pending",
      createdBy: identity.subject,
      createdAt,
      expiresAt: createdAt + 30 * 24 * 60 * 60 * 1000,
    });
  },
});

export const cancelInvitation = mutation({
  args: { firmId: v.id("firms"), invitationId: v.id("invitations") },
  handler: async (ctx, { firmId, invitationId }) => {
    const { membership } = await requireFirmRole(ctx, firmId, [
      "owner",
      "admin",
    ]);
    const invitation = await ctx.db.get(invitationId);
    if (!invitation || invitation.firmId !== firmId) {
      throw new Error("INVITATION_NOT_FOUND");
    }
    if (invitation.role === "admin" && membership.role !== "owner") {
      throw new Error("FORBIDDEN");
    }
    if (invitation.status !== "pending")
      throw new Error("INVITATION_NOT_PENDING");
    await ctx.db.patch(invitationId, { status: "cancelled" });
    return { clerkInvitationId: invitation.clerkInvitationId };
  },
});

export const recordInvitationSent = mutation({
  args: {
    firmId: v.id("firms"),
    invitationId: v.id("invitations"),
    clerkInvitationId: v.string(),
  },
  handler: async (ctx, { firmId, invitationId, clerkInvitationId }) => {
    await requireFirmRole(ctx, firmId, ["owner", "admin"]);
    const invitation = await ctx.db.get(invitationId);
    if (
      !invitation ||
      invitation.firmId !== firmId ||
      invitation.status !== "pending"
    ) {
      throw new Error("INVITATION_NOT_PENDING");
    }
    await ctx.db.patch(invitationId, { clerkInvitationId });
  },
});

export const acceptInvitation = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const identity = await requireIdentity(ctx);
    const invitation = await ctx.db
      .query("invitations")
      .withIndex("by_token", (index) => index.eq("token", token))
      .unique();
    if (!invitation || invitation.status !== "pending") {
      throw new Error("INVITATION_NOT_PENDING");
    }
    if (invitation.expiresAt <= Date.now())
      throw new Error("INVITATION_EXPIRED");

    const existingMembership = await ctx.db
      .query("memberships")
      .withIndex("by_subject", (index) => index.eq("subject", identity.subject))
      .first();
    if (existingMembership) throw new Error("USER_ALREADY_HAS_WORKSPACE");

    const acceptedAt = Date.now();
    await ctx.db.insert("memberships", {
      firmId: invitation.firmId,
      subject: identity.subject,
      email: invitation.email,
      name: cleanName(identity.name),
      role: invitation.role,
      segmentIds: invitation.segmentIds,
      status: "active",
      createdAt: acceptedAt,
    });
    await ctx.db.patch(invitation._id, {
      status: "accepted",
      acceptedSubject: identity.subject,
      acceptedAt,
    });
    return { firmId: invitation.firmId };
  },
});

export const updateMember = mutation({
  args: {
    firmId: v.id("firms"),
    membershipId: v.id("memberships"),
    role: v.optional(roleValidator),
    segmentIds: v.optional(v.array(v.id("segments"))),
    status: v.optional(v.union(v.literal("active"), v.literal("inactive"))),
  },
  handler: async (ctx, { firmId, membershipId, role, segmentIds, status }) => {
    const { identity, membership: actor } = await requireFirmRole(ctx, firmId, [
      "owner",
      "admin",
    ]);
    if (role === undefined && status === undefined && segmentIds === undefined)
      throw new Error("NO_MEMBER_CHANGES");
    const target = await ctx.db.get(membershipId);
    if (!target || target.firmId !== firmId)
      throw new Error("MEMBER_NOT_FOUND");
    const firm = await ctx.db.get(firmId);
    if (!firm) throw new Error("FIRM_NOT_FOUND");
    if (
      actor.role !== "owner" &&
      (isEnterprise(target.role) || (role !== undefined && isEnterprise(role)))
    ) {
      throw new Error("FORBIDDEN");
    }
    if (
      target.role === "owner" &&
      ((role !== undefined && role !== "owner") || status === "inactive")
    ) {
      const owners = await ctx.db
        .query("memberships")
        .withIndex("by_firm_and_subject", (index) => index.eq("firmId", firmId))
        .filter((filter) => filter.eq(filter.field("role"), "owner"))
        .filter((filter) => filter.eq(filter.field("status"), "active"))
        .collect();
      if (owners.length <= 1) throw new Error("LAST_OWNER_REQUIRED");
      if (actor.role !== "owner") throw new Error("FORBIDDEN");
    }
    if (target.subject === identity.subject && status === "inactive") {
      throw new Error("CANNOT_DEACTIVATE_SELF");
    }
    const segments =
      segmentIds === undefined
        ? undefined
        : await cleanSegments(ctx, firmId, segmentIds);
    await ctx.db.patch(membershipId, {
      ...(role === undefined ? {} : { role }),
      ...(segments === undefined ? {} : { segmentIds: segments }),
      ...(status === undefined ? {} : { status }),
    });
  },
});

// Segment ids must belong to this firm and be live; duplicates dropped.
async function cleanSegments(
  ctx: QueryCtx,
  firmId: Id<"firms">,
  segmentIds: Id<"segments">[] | undefined,
) {
  const unique = [...new Set(segmentIds ?? [])];
  if (unique.length > 20) throw new Error("TOO_MANY_SEGMENTS");
  for (const id of unique) {
    const segment = await ctx.db.get(id);
    if (!segment || segment.firmId !== firmId || segment.archived)
      throw new Error("SEGMENT_NOT_FOUND");
  }
  return unique;
}

function cleanName(name: string | undefined) {
  const value = name?.trim();
  return value ? value.slice(0, 120) : undefined;
}

/**
 * Keeps the caller's display name on their memberships in step with the
 * sign-in provider, so colleagues see names instead of email addresses.
 */
export const syncProfile = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const name = cleanName(identity.name);
    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_subject", (q) => q.eq("subject", identity.subject))
      .take(10);
    for (const membership of memberships) {
      const patch: { name?: string; email?: string } = {};
      if (name && membership.name !== name) patch.name = name;
      if (identity.email && !membership.email) patch.email = identity.email;
      if (Object.keys(patch).length) await ctx.db.patch(membership._id, patch);
    }
    return null;
  },
});
