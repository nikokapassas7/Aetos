import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  isEnterprise,
  memberLabel,
  projectAccessFor,
  requireFirmMembership,
  requireFirmRole,
  requireProjectAccess,
} from "./access";

/**
 * Company > segments > projects (decision 2026-11-11). Enterprise members
 * create, rename and archive segments and place people in them. Segment
 * Leads (and Enterprise) put people on projects.
 */

const MAX_SEGMENTS = 100;
const MAX_MEMBERS = 500;
const projectScope = { firmId: v.id("firms"), projectId: v.id("projects") };

function cleanSegmentName(name: string) {
  const value = name.trim().replace(/\s+/g, " ");
  if (value.length < 1 || value.length > 60)
    throw new Error("INVALID_SEGMENT_NAME");
  return value;
}

export const list = query({
  args: { firmId: v.id("firms") },
  handler: async (ctx, { firmId }) => {
    const { membership } = await requireFirmMembership(ctx, firmId);
    const segments = await ctx.db
      .query("segments")
      .withIndex("by_firm", (q) => q.eq("firmId", firmId))
      .take(MAX_SEGMENTS);
    return {
      canManage: isEnterprise(membership.role),
      mine: membership.segmentIds ?? [],
      segments: segments
        .map(({ _id, name, archived }) => ({
          _id,
          name,
          archived: Boolean(archived),
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  },
});

export const create = mutation({
  args: { firmId: v.id("firms"), name: v.string() },
  handler: async (ctx, { firmId, name }) => {
    const { identity } = await requireFirmRole(ctx, firmId, ["owner", "admin"]);
    const clean = cleanSegmentName(name);
    const existing = await ctx.db
      .query("segments")
      .withIndex("by_firm", (q) => q.eq("firmId", firmId))
      .take(MAX_SEGMENTS);
    if (existing.length >= MAX_SEGMENTS) throw new Error("TOO_MANY_SEGMENTS");
    if (
      existing.some(
        (segment) => segment.name.toLowerCase() === clean.toLowerCase(),
      )
    )
      throw new Error("SEGMENT_NAME_TAKEN");
    return await ctx.db.insert("segments", {
      firmId,
      name: clean,
      createdBy: identity.subject,
      createdAt: Date.now(),
    });
  },
});

export const update = mutation({
  args: {
    firmId: v.id("firms"),
    segmentId: v.id("segments"),
    name: v.optional(v.string()),
    archived: v.optional(v.boolean()),
  },
  handler: async (ctx, { firmId, segmentId, name, archived }) => {
    await requireFirmRole(ctx, firmId, ["owner", "admin"]);
    const segment = await ctx.db.get(segmentId);
    if (!segment || segment.firmId !== firmId)
      throw new Error("SEGMENT_NOT_FOUND");
    const patch: Partial<Doc<"segments">> = {};
    if (name !== undefined) {
      const clean = cleanSegmentName(name);
      const clash = (
        await ctx.db
          .query("segments")
          .withIndex("by_firm", (q) => q.eq("firmId", firmId))
          .take(MAX_SEGMENTS)
      ).some(
        (other) =>
          other._id !== segmentId &&
          other.name.toLowerCase() === clean.toLowerCase(),
      );
      if (clash) throw new Error("SEGMENT_NAME_TAKEN");
      patch.name = clean;
    }
    if (archived !== undefined) patch.archived = archived;
    await ctx.db.patch(segmentId, patch);
    return null;
  },
});

/**
 * Moves a project into a segment. Enterprise may pick any segment; a Segment
 * Lead may move a project they edit into one of their own segments.
 */
export const setProjectSegment = mutation({
  args: { ...projectScope, segmentId: v.union(v.id("segments"), v.null()) },
  handler: async (ctx, args) => {
    const { membership, project } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "view",
    ).catch(async (error: Error) => {
      // Enterprise manages structure even on projects they only read.
      if (error.message !== "FORBIDDEN_READ_ONLY") throw error;
      const access = await requireFirmRole(ctx, args.firmId, [
        "owner",
        "admin",
      ]);
      const target = await ctx.db.get(args.projectId);
      if (!target) throw new Error("FORBIDDEN");
      return { ...access, project: target };
    });
    const enterprise = isEnterprise(membership.role);
    if (!enterprise && membership.role !== "segment_lead")
      throw new Error("FORBIDDEN");
    if (args.segmentId) {
      const segment = await ctx.db.get(args.segmentId);
      if (!segment || segment.firmId !== args.firmId || segment.archived)
        throw new Error("SEGMENT_NOT_FOUND");
      if (!enterprise && !membership.segmentIds?.includes(args.segmentId))
        throw new Error("FORBIDDEN");
    } else if (!enterprise) throw new Error("FORBIDDEN");
    await ctx.db.patch(project._id, {
      segmentId: args.segmentId ?? undefined,
    });
    return null;
  },
});

/** The people on a project, and whether the viewer can change that list. */
export const projectPeople = query({
  args: projectScope,
  handler: async (ctx, args) => {
    const access = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "view",
    );
    const { project, membership } = access;
    const members = await ctx.db
      .query("memberships")
      .withIndex("by_firm_and_subject", (q) => q.eq("firmId", args.firmId))
      .take(MAX_MEMBERS);
    const active = members.filter((member) => member.status === "active");
    const assigned = new Set(
      (
        await ctx.db
          .query("projectMembers")
          .withIndex("by_project", (q) => q.eq("projectId", project._id))
          .take(MAX_MEMBERS)
      )
        .filter((row) => row.active)
        .map((row) => row.subject),
    );
    const people = [];
    for (const member of active) {
      const rights = await projectAccessFor(ctx, member, project);
      if (!rights.onProject) continue;
      people.push({
        subject: member.subject,
        label: memberLabel(member),
        role: member.role,
        reviewer: rights.reviewer,
        creator: project.createdBy === member.subject,
        // Only an assignment can be undone here; creators, reviewers and
        // visit leads stay on the project through that tie.
        assigned: assigned.has(member.subject),
      });
    }
    people.sort((a, b) => a.label.localeCompare(b.label));
    const segment = project.segmentId
      ? await ctx.db.get(project.segmentId)
      : null;
    const onIt = new Set(people.map((person) => person.subject));
    return {
      viewer: membership.subject,
      level: access.level,
      canAssign: access.canAssignPeople,
      canMove:
        isEnterprise(membership.role) ||
        (membership.role === "segment_lead" && access.level === "edit"),
      segment: segment ? { _id: segment._id, name: segment.name } : null,
      people,
      candidates: access.canAssignPeople
        ? active
            .filter((member) => !onIt.has(member.subject))
            .map((member) => ({
              subject: member.subject,
              label: memberLabel(member),
              role: member.role,
              inSegment: Boolean(
                project.segmentId &&
                member.segmentIds?.includes(project.segmentId),
              ),
            }))
            .sort(
              (a, b) =>
                Number(b.inSegment) - Number(a.inSegment) ||
                a.label.localeCompare(b.label),
            )
        : [],
    };
  },
});

/** Puts someone on a project, or takes them off. Removal is recorded. */
export const setProjectMember = mutation({
  args: { ...projectScope, subject: v.string(), active: v.boolean() },
  handler: async (ctx, args) => {
    const { identity, membership } = await requireFirmMembership(
      ctx,
      args.firmId,
    );
    const project = await ctx.db.get(args.projectId);
    if (!project || project.firmId !== args.firmId)
      throw new Error("FORBIDDEN");
    if (!(await projectAccessFor(ctx, membership, project)).canAssignPeople)
      throw new Error("FORBIDDEN");
    const target = await ctx.db
      .query("memberships")
      .withIndex("by_firm_and_subject", (q) =>
        q.eq("firmId", args.firmId).eq("subject", args.subject),
      )
      .unique();
    if (!target || (args.active && target.status !== "active"))
      throw new Error("MEMBER_NOT_FOUND");
    const existing = await ctx.db
      .query("projectMembers")
      .withIndex("by_project_and_subject", (q) =>
        q.eq("projectId", args.projectId).eq("subject", args.subject),
      )
      .first();
    const now = Date.now();
    if (!existing) {
      if (!args.active) return null;
      await ctx.db.insert("projectMembers", {
        firmId: args.firmId,
        projectId: args.projectId,
        subject: args.subject,
        active: true,
        addedBy: identity.subject,
        addedAt: now,
      });
      return null;
    }
    if (existing.active === args.active) return null;
    await ctx.db.patch(
      existing._id,
      args.active
        ? {
            active: true,
            addedBy: identity.subject,
            addedAt: now,
            removedBy: undefined,
            removedAt: undefined,
          }
        : { active: false, removedBy: identity.subject, removedAt: now },
    );
    return null;
  },
});
