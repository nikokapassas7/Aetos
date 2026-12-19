import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  projectAccessFor,
  requireFirmMembership,
  requireProjectCreator,
} from "./access";

// The projects a member can open, and starting a new one.

export const listProjects = query({
  args: { firmId: v.id("firms") },
  handler: async (ctx, { firmId }) => {
    const { membership } = await requireFirmMembership(ctx, firmId);
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_firm", (q) => q.eq("firmId", firmId))
      .take(500);
    const rows = [];
    for (const project of projects) {
      const rights = await projectAccessFor(ctx, membership, project);
      if (rights.level === "none") continue;
      rows.push(project);
    }
    return rows;
  },
});

export const createProject = mutation({
  args: {
    firmId: v.id("firms"),
    name: v.string(),
    siteName: v.string(),
    number: v.optional(v.string()),
    segmentId: v.optional(v.id("segments")),
  },
  handler: async (ctx, { firmId, name, siteName, number, segmentId }) => {
    const { identity } = await requireProjectCreator(ctx, firmId, segmentId);
    const cleanName = name.trim();
    const cleanSite = siteName.trim();
    if (
      !cleanName ||
      cleanName.length > 120 ||
      !cleanSite ||
      cleanSite.length > 160
    )
      throw new Error("INVALID_PROJECT_DETAILS");
    const cleanNumber = number?.trim() || undefined;
    if (cleanNumber && cleanNumber.length > 40)
      throw new Error("INVALID_PROJECT_DETAILS");
    return {
      projectId: await ctx.db.insert("projects", {
        firmId,
        name: cleanName,
        siteName: cleanSite,
        number: cleanNumber,
        segmentId,
        createdBy: identity.subject,
        createdAt: Date.now(),
      }),
    };
  },
});
