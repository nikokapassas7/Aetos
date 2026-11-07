import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireProjectAccess } from "./access";
import { dateChecked, labelOf, text } from "./projectImpact";

// Simple project milestones (INC-012): permit, tender, IFC and similar
// deadlines shown on the project timeline. A manual list with a dated history.
// It is deliberately not a scheduler: nothing moves another date.

type Scope = { firmId: Id<"firms">; projectId: Id<"projects"> };
type Identity = { subject: string; name?: string; email?: string };

const MAX_MILESTONES = 200;
const projectScope = { firmId: v.id("firms"), projectId: v.id("projects") };
const kindValidator = v.union(
  v.literal("permit"),
  v.literal("tender"),
  v.literal("ifc"),
  v.literal("client_review"),
  v.literal("stage_end"),
  v.literal("coordination_meeting"),
  v.literal("substantial_completion"),
  v.literal("other"),
  v.literal("custom"),
);

const MAX_CUSTOM_TYPES = 30;

// Project-specific milestone type names: trimmed, unique ignoring case, short.
export function cleanTypes(values: string[] | undefined) {
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const value of values ?? []) {
    const name = text(value, 40);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    clean.push(name);
  }
  if (clean.length > MAX_CUSTOM_TYPES) throw new Error("INVALID_DETAILS");
  return clean;
}

// Milestones are set by project leaders (firm owners and administrators), not
// by every engineer on the project.
async function requireLeader(ctx: QueryCtx, scope: Scope) {
  const access = await requireProjectAccess(
    ctx,
    scope.firmId,
    scope.projectId,
    "edit",
  );
  if (access.membership.role === "engineer") throw new Error("FORBIDDEN");
  return access;
}

// A custom type is stored by name and remembered on the project so it can be
// chosen again.
async function typeChecked(
  ctx: MutationCtx,
  project: Doc<"projects">,
  kind: Doc<"projectMilestones">["kind"],
  label: string | undefined,
) {
  if (kind !== "custom") return undefined;
  const name = text(label, 40, true)!;
  const known = project.customMilestoneTypes ?? [];
  const match = known.find((item) => item.toLowerCase() === name.toLowerCase());
  if (match) return match;
  await ctx.db.patch(project._id, {
    customMilestoneTypes: cleanTypes([...known, name]),
  });
  return name;
}

async function milestoneIn(
  ctx: QueryCtx,
  scope: Scope,
  milestoneId: Id<"projectMilestones">,
) {
  const row = await ctx.db.get(milestoneId);
  if (!row || row.projectId !== scope.projectId || row.firmId !== scope.firmId)
    throw new Error("NOT_FOUND");
  return row;
}

async function stageChecked(
  ctx: QueryCtx,
  scope: Scope,
  stageId: Id<"projectStages"> | undefined,
) {
  if (!stageId) return undefined;
  const stage = await ctx.db.get(stageId);
  if (!stage || stage.projectId !== scope.projectId)
    throw new Error("INVALID_DETAILS");
  return stage._id;
}

async function log(
  ctx: MutationCtx,
  row: Doc<"projectMilestones">,
  action: Doc<"projectMilestoneEvents">["action"],
  identity: Identity,
  change: { from?: string; to?: string; reason?: string } = {},
) {
  await ctx.db.insert("projectMilestoneEvents", {
    firmId: row.firmId,
    projectId: row.projectId,
    milestoneId: row._id,
    action,
    ...change,
    actor: identity.subject,
    actorLabel: labelOf(identity),
    occurredAt: Date.now(),
  });
}

export const create = mutation({
  args: {
    ...projectScope,
    kind: kindValidator,
    customLabel: v.optional(v.string()),
    title: v.string(),
    date: v.string(),
    stageId: v.optional(v.id("projectStages")),
  },
  returns: v.id("projectMilestones"),
  handler: async (ctx, args) => {
    const { identity, project } = await requireLeader(ctx, args);
    const existing = await ctx.db
      .query("projectMilestones")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(MAX_MILESTONES + 1);
    if (existing.length > MAX_MILESTONES) throw new Error("INVALID_DETAILS");
    const now = Date.now();
    const id = await ctx.db.insert("projectMilestones", {
      firmId: args.firmId,
      projectId: args.projectId,
      kind: args.kind,
      customLabel: await typeChecked(ctx, project, args.kind, args.customLabel),
      title: text(args.title, 120, true)!,
      date: dateChecked(args.date)!,
      stageId: await stageChecked(ctx, args, args.stageId),
      status: "planned",
      createdBy: identity.subject,
      createdAt: now,
      updatedAt: now,
    });
    await log(ctx, (await ctx.db.get(id))!, "created", identity, {
      to: args.date,
    });
    return id;
  },
});

// Edit details. Moving the date needs a reason so slips stay visible later.
export const update = mutation({
  args: {
    ...projectScope,
    milestoneId: v.id("projectMilestones"),
    kind: v.optional(kindValidator),
    customLabel: v.optional(v.string()),
    title: v.optional(v.string()),
    date: v.optional(v.string()),
    stageId: v.optional(v.union(v.id("projectStages"), v.null())),
    reason: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity, project } = await requireLeader(ctx, args);
    const row = await milestoneIn(ctx, args, args.milestoneId);
    if (row.status === "cancelled") throw new Error("MILESTONE_CANCELLED");
    const reason = text(args.reason, 300);
    const patch: Partial<Doc<"projectMilestones">> = { updatedAt: Date.now() };
    let dateChange: [string, string] | undefined;
    let detailsChanged = false;
    if (args.date !== undefined) {
      const date = dateChecked(args.date)!;
      if (date !== row.date) {
        if (!reason) throw new Error("REASON_REQUIRED");
        patch.date = date;
        dateChange = [row.date, date];
      }
    }
    if (args.title !== undefined) {
      const title = text(args.title, 120, true)!;
      if (title !== row.title) {
        patch.title = title;
        detailsChanged = true;
      }
    }
    if (args.kind !== undefined) {
      const customLabel = await typeChecked(
        ctx,
        project,
        args.kind,
        args.customLabel,
      );
      if (args.kind !== row.kind || customLabel !== row.customLabel) {
        patch.kind = args.kind;
        patch.customLabel = customLabel;
        detailsChanged = true;
      }
    }
    if (args.stageId !== undefined) {
      const stageId = await stageChecked(ctx, args, args.stageId ?? undefined);
      if (stageId !== row.stageId) {
        patch.stageId = stageId;
        detailsChanged = true;
      }
    }
    if (!dateChange && !detailsChanged) return null;
    await ctx.db.patch(row._id, patch);
    if (dateChange)
      await log(ctx, row, "date_changed", identity, {
        from: dateChange[0],
        to: dateChange[1],
        reason,
      });
    if (detailsChanged) await log(ctx, row, "details_changed", identity);
    return null;
  },
});

export const setStatus = mutation({
  args: {
    ...projectScope,
    milestoneId: v.id("projectMilestones"),
    status: v.union(
      v.literal("planned"),
      v.literal("done"),
      v.literal("cancelled"),
    ),
    doneDate: v.optional(v.string()),
    issuePackageId: v.optional(v.id("projectIssuePackages")),
    reason: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity } = await requireLeader(ctx, args);
    const row = await milestoneIn(ctx, args, args.milestoneId);
    if (row.status === args.status) return null;
    const reason = text(args.reason, 300);
    if (args.status === "cancelled" && !reason)
      throw new Error("REASON_REQUIRED");
    const patch: Partial<Doc<"projectMilestones">> = {
      status: args.status,
      updatedAt: Date.now(),
    };
    if (args.status === "done") {
      patch.doneDate = dateChecked(args.doneDate) ?? undefined;
      if (args.issuePackageId) {
        const pkg = await ctx.db.get(args.issuePackageId);
        if (!pkg || pkg.projectId !== args.projectId)
          throw new Error("INVALID_DETAILS");
        patch.issuePackageId = pkg._id;
      }
    } else {
      patch.doneDate = undefined;
      patch.issuePackageId = undefined;
    }
    await ctx.db.patch(row._id, patch);
    await log(
      ctx,
      row,
      args.status === "done"
        ? "done"
        : args.status === "cancelled"
          ? "cancelled"
          : "reopened",
      identity,
      { from: row.status, to: args.status, reason },
    );
    return null;
  },
});

// Planned date for a site visit, shown on the timeline. Empty clears it.
export const setVisitDate = mutation({
  args: {
    ...projectScope,
    visitId: v.id("siteVisits"),
    plannedDate: v.union(v.string(), v.null()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "edit");
    const visit = await ctx.db.get(args.visitId);
    if (
      !visit ||
      visit.projectId !== args.projectId ||
      visit.firmId !== args.firmId
    )
      throw new Error("NOT_FOUND");
    await ctx.db.patch(visit._id, {
      plannedDate: dateChecked(args.plannedDate ?? undefined),
    });
    return null;
  },
});

export const list = query({
  args: projectScope,
  handler: async (ctx, args) => {
    const { membership, project } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "view",
    );
    const rows = await ctx.db
      .query("projectMilestones")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(MAX_MILESTONES);
    const stages = new Map<string, string>();
    const milestones = [];
    for (const row of rows) {
      if (row.status === "cancelled") continue;
      let stageName: string | undefined;
      if (row.stageId) {
        if (!stages.has(row.stageId))
          stages.set(row.stageId, (await ctx.db.get(row.stageId))?.name ?? "");
        stageName = stages.get(row.stageId) || undefined;
      }
      const moves = await ctx.db
        .query("projectMilestoneEvents")
        .withIndex("by_milestone", (q) => q.eq("milestoneId", row._id))
        .take(100);
      milestones.push({
        ...row,
        stageName,
        dateMoves: moves.filter((e) => e.action === "date_changed").length,
      });
    }
    milestones.sort((a, b) => a.date.localeCompare(b.date));
    const visits = (
      await ctx.db
        .query("siteVisits")
        .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
        .take(200)
    )
      .filter((visit) => visit.plannedDate)
      .map((visit) => ({
        _id: visit._id,
        title: visit.title,
        plannedDate: visit.plannedDate!,
      }))
      .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
    return {
      milestones,
      visits,
      canManage: membership.role !== "engineer",
      customTypes: project.customMilestoneTypes ?? [],
    };
  },
});

export const history = query({
  args: { ...projectScope, milestoneId: v.id("projectMilestones") },
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "view");
    await milestoneIn(ctx, args, args.milestoneId);
    return await ctx.db
      .query("projectMilestoneEvents")
      .withIndex("by_milestone", (q) => q.eq("milestoneId", args.milestoneId))
      .order("desc")
      .take(100);
  },
});
