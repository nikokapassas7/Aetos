import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireProjectAccess } from "./access";
import { labelOf, text } from "./projectShared";

// Project details: name, site, number and status. Project leaders change
// them. The baseline (decision 21) switches the record from direct edits to
// change review.

const projectScope = { firmId: v.id("firms"), projectId: v.id("projects") };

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
    const { project, manager, level, reviewer } = await requireProjectAccess(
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
      status: project.status ?? ("active" as const),
      baseline: project.baselinedAt
        ? {
            at: project.baselinedAt,
            label: project.baselineLabel ?? "Baseline",
            byLabel: project.baselinedByLabel ?? "Project lead",
          }
        : null,
      canManage: manager,
      // Approves changes and locks or unlocks the baseline.
      canReview: reviewer,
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
    status: v.optional(
      v.union(v.literal("active"), v.literal("on_hold"), v.literal("closed")),
    ),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireLeader(ctx, args);
    const patch: Record<string, unknown> = {};
    if (args.name !== undefined) patch.name = text(args.name, 120, true);
    if (args.siteName !== undefined)
      patch.siteName = text(args.siteName, 160, true);
    if (args.number !== undefined) patch.number = text(args.number, 40);
    if (args.status !== undefined) patch.status = args.status;
    await ctx.db.patch(args.projectId, patch);
    return null;
  },
});

/**
 * Baselines the record (decision 21), for example at IFC. Before it, people
 * who can edit the project change equipment details and specification values
 * directly. After it, every change is a proposal an approver decides.
 * Lifting the baseline goes back to direct edits.
 */
export const setBaseline = mutation({
  args: {
    ...projectScope,
    locked: v.boolean(),
    label: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity, reviewer } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    if (!reviewer) throw new Error("FORBIDDEN");
    if (args.locked) {
      await ctx.db.patch(args.projectId, {
        baselinedAt: Date.now(),
        baselinedBy: identity.subject,
        baselinedByLabel: labelOf(identity),
        baselineLabel: text(args.label, 40) ?? "Baseline",
      });
    } else {
      await ctx.db.patch(args.projectId, {
        baselinedAt: undefined,
        baselinedBy: undefined,
        baselinedByLabel: undefined,
        baselineLabel: undefined,
      });
    }
    return null;
  },
});
