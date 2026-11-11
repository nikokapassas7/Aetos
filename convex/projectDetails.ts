import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireProjectAccess } from "./access";
import { text } from "./projectImpact";
import { cleanTypes } from "./projectMilestones";

// Project details (INC-014): number, brief description, status and an optional
// banner image such as a rendering. Only project leaders (firm owners and
// administrators) change them. Which phase a project is in is not stored: it is
// worked out from the milestones on screen.

const projectScope = { firmId: v.id("firms"), projectId: v.id("projects") };
const MAX_BANNER_BYTES = 5 * 1024 * 1024;
const BANNER_TYPES = ["image/png", "image/jpeg", "image/webp"];

async function requireLeader(
  ctx: MutationCtx,
  scope: { firmId: Id<"firms">; projectId: Id<"projects"> },
) {
  const access = await requireProjectAccess(
    ctx,
    scope.firmId,
    scope.projectId,
    "edit",
  );
  if (!access.manager) throw new Error("FORBIDDEN");
  return access;
}

export const get = query({
  args: projectScope,
  handler: async (ctx, args) => {
    const { project, manager, level } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "view",
    );
    const segment = project.segmentId
      ? await ctx.db.get(project.segmentId)
      : null;
    return {
      name: project.name,
      siteName: project.siteName,
      number: project.number,
      description: project.description,
      status: project.status ?? ("active" as const),
      bannerUrl: project.bannerStorageId
        ? await ctx.storage.getUrl(project.bannerStorageId)
        : null,
      customMilestoneTypes: project.customMilestoneTypes ?? [],
      canManage: manager,
      // False for people who can read this project but are not on it.
      canEdit: level === "edit",
      segment: segment?.name ?? null,
    };
  },
});

export const update = mutation({
  args: {
    ...projectScope,
    name: v.optional(v.string()),
    siteName: v.optional(v.string()),
    number: v.optional(v.string()),
    description: v.optional(v.string()),
    status: v.optional(
      v.union(v.literal("active"), v.literal("on_hold"), v.literal("closed")),
    ),
    customMilestoneTypes: v.optional(v.array(v.string())),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireLeader(ctx, args);
    const patch: Record<string, unknown> = {};
    if (args.name !== undefined) patch.name = text(args.name, 120, true);
    if (args.siteName !== undefined)
      patch.siteName = text(args.siteName, 160, true);
    if (args.number !== undefined) patch.number = text(args.number, 40);
    if (args.description !== undefined)
      patch.description = text(args.description, 500);
    if (args.status !== undefined) patch.status = args.status;
    if (args.customMilestoneTypes !== undefined)
      patch.customMilestoneTypes = cleanTypes(args.customMilestoneTypes);
    await ctx.db.patch(args.projectId, patch);
    return null;
  },
});

export const generateBannerUploadUrl = mutation({
  args: projectScope,
  returns: v.string(),
  handler: async (ctx, args) => {
    await requireLeader(ctx, args);
    return await ctx.storage.generateUploadUrl();
  },
});

// The upload happens from the browser; this records it after checking that
// what arrived is a reasonably small image.
export const setBanner = mutation({
  args: { ...projectScope, storageId: v.id("_storage") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { project } = await requireLeader(ctx, args);
    const file = await ctx.db.system.get(args.storageId);
    if (
      !file ||
      // The type comes from the upload header; a file sent without one is
      // only ever shown in an <img>, where a non-image simply does not render.
      (file.contentType !== undefined &&
        !BANNER_TYPES.includes(file.contentType)) ||
      file.size > MAX_BANNER_BYTES
    ) {
      await ctx.storage.delete(args.storageId);
      throw new Error("INVALID_BANNER");
    }
    if (project.bannerStorageId && project.bannerStorageId !== args.storageId)
      await ctx.storage.delete(project.bannerStorageId);
    await ctx.db.patch(args.projectId, { bannerStorageId: args.storageId });
    return null;
  },
});

export const removeBanner = mutation({
  args: projectScope,
  returns: v.null(),
  handler: async (ctx, args) => {
    const { project } = await requireLeader(ctx, args);
    if (project.bannerStorageId) {
      await ctx.storage.delete(project.bannerStorageId);
      await ctx.db.patch(args.projectId, { bannerStorageId: undefined });
    }
    return null;
  },
});
