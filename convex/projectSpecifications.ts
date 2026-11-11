import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireProjectAccess } from "./access";
import { matchesValueType, valueTypeValidator, type ValueType } from "./values";
import schema from "./schema";

const projectScope = { firmId: v.id("firms"), projectId: v.id("projects") };
const equipmentScope = {
  ...projectScope,
  equipmentId: v.id("projectEquipment"),
};
const sourceStatus = v.union(
  v.literal("available"),
  v.literal("unverified"),
  v.literal("missing"),
  v.literal("inaccessible"),
  v.literal("superseded"),
);
const valueType = valueTypeValidator;
type Scope = { firmId: Id<"firms">; projectId: Id<"projects"> };
function text(value: string | undefined, limit: number, required = false) {
  const result = value?.trim();
  if ((required && !result) || (result && result.length > limit))
    throw new Error("INVALID_DETAILS");
  return result || undefined;
}
async function equipmentAccess(
  ctx: QueryCtx,
  args: Scope & { equipmentId: Id<"projectEquipment"> },
  action: "view" | "edit" | "review",
) {
  const access = await requireProjectAccess(
    ctx,
    args.firmId,
    args.projectId,
    action,
  );
  const equipment = await ctx.db.get(args.equipmentId);
  if (
    !equipment ||
    equipment.firmId !== args.firmId ||
    equipment.projectId !== args.projectId
  )
    throw new Error("FORBIDDEN");
  return access;
}
async function getSource(
  ctx: QueryCtx,
  scope: Scope,
  sourceId: Id<"projectSources">,
) {
  const source = await ctx.db.get(sourceId);
  if (
    !source ||
    source.firmId !== scope.firmId ||
    source.projectId !== scope.projectId
  )
    throw new Error("FORBIDDEN");
  const check = await ctx.db
    .query("projectSourceChecks")
    .withIndex("by_source", (q) => q.eq("sourceId", sourceId))
    .order("desc")
    .first();
  return { ...source, status: check?.status ?? ("unverified" as const), check };
}
function bounded<T>(rows: T[]) {
  if (rows.length > 200) throw new Error("RECORD_LIMIT_REACHED");
  return rows;
}

export const addSource = mutation({
  args: {
    ...projectScope,
    title: v.string(),
    revision: v.optional(v.string()),
    sourceDate: v.optional(v.string()),
    citation: v.optional(v.string()),
    url: v.optional(v.string()),
  },
  returns: v.id("projectSources"),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const title = text(args.title, 200, true)!;
    const revision = text(args.revision, 100);
    const citation = text(args.citation, 500);
    const sourceDate = text(args.sourceDate, 10);
    const url = text(args.url, 2000);
    if (
      sourceDate &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(sourceDate) ||
        !Number.isFinite(Date.parse(sourceDate)) ||
        new Date(sourceDate).toISOString().slice(0, 10) !== sourceDate)
    )
      throw new Error("INVALID_SOURCE_DATE");
    if (url) {
      try {
        const parsed = new URL(url);
        if (
          !["http:", "https:"].includes(parsed.protocol) ||
          parsed.username ||
          parsed.password
        )
          throw new Error();
      } catch {
        throw new Error("INVALID_SOURCE_URL");
      }
    }
    const existing = await ctx.db
      .query("projectSources")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(200);
    if (existing.length >= 200) throw new Error("RECORD_LIMIT_REACHED");
    return ctx.db.insert("projectSources", {
      firmId: args.firmId,
      projectId: args.projectId,
      title,
      revision,
      sourceDate,
      citation,
      url,
      createdBy: identity.subject,
      createdAt: Date.now(),
    });
  },
});
export const checkSource = mutation({
  args: {
    ...projectScope,
    sourceId: v.id("projectSources"),
    status: sourceStatus,
    reason: v.string(),
  },
  returns: v.id("projectSourceChecks"),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      args.status === "available" ? "review" : "edit",
    );
    await getSource(ctx, args, args.sourceId);
    return ctx.db.insert("projectSourceChecks", {
      firmId: args.firmId,
      projectId: args.projectId,
      sourceId: args.sourceId,
      status: args.status,
      reason: text(args.reason, 500, true)!,
      actor: identity.subject,
      actorLabel: identity.name || identity.email || "Project member",
      checkedAt: Date.now(),
    });
  },
});
export const createDraft = mutation({
  args: {
    ...equipmentScope,
    field: v.string(),
    value: v.union(v.string(), v.number(), v.boolean()),
    valueType,
    unit: v.optional(v.string()),
    sourceId: v.optional(v.id("projectSources")),
    reason: v.string(),
  },
  returns: v.id("projectSpecRevisions"),
  handler: async (ctx, args) => {
    const { identity } = await equipmentAccess(ctx, args, "edit");
    const field = text(args.field, 100, true)!.toLowerCase();
    const unit = text(args.unit, 40);
    const reason = text(args.reason, 500, true)!;
    if (!matchesValueType(args.valueType, args.value))
      throw new Error("INVALID_VALUE_TYPE");
    if (args.valueType === "number" && !unit) throw new Error("UNIT_REQUIRED");
    if (args.sourceId) await getSource(ctx, args, args.sourceId);
    const existing = await ctx.db
      .query("projectSpecRevisions")
      .withIndex("by_equipment", (q) => q.eq("equipmentId", args.equipmentId))
      .take(200);
    if (existing.length >= 200) throw new Error("RECORD_LIMIT_REACHED");
    return ctx.db.insert("projectSpecRevisions", {
      firmId: args.firmId,
      projectId: args.projectId,
      equipmentId: args.equipmentId,
      field,
      value: typeof args.value === "string" ? args.value.trim() : args.value,
      valueType: args.valueType,
      unit,
      sourceId: args.sourceId,
      reason,
      createdBy: identity.subject,
      createdByLabel: identity.name || identity.email || "Project member",
      createdAt: Date.now(),
    });
  },
});
export const approve = mutation({
  args: {
    ...equipmentScope,
    revisionId: v.id("projectSpecRevisions"),
    expectedApprovalId: v.optional(v.id("projectSpecApprovals")),
    reason: v.string(),
  },
  returns: v.id("projectSpecApprovals"),
  handler: async (ctx, args) => {
    const { identity } = await equipmentAccess(ctx, args, "review");
    const revision = await ctx.db.get(args.revisionId);
    if (
      !revision ||
      revision.equipmentId !== args.equipmentId ||
      revision.projectId !== args.projectId ||
      revision.firmId !== args.firmId
    )
      throw new Error("FORBIDDEN");
    const approvals = bounded(
      await ctx.db
        .query("projectSpecApprovals")
        .withIndex("by_equipment", (q) => q.eq("equipmentId", args.equipmentId))
        .order("desc")
        .take(201),
    );
    const current = approvals.find((row) => row.field === revision.field);
    if (current?._id !== args.expectedApprovalId) throw new Error("CONFLICT");
    if (approvals.some((row) => row.revisionId === args.revisionId))
      throw new Error("ALREADY_REVIEWED");
    if (!revision.sourceId) throw new Error("SOURCE_REQUIRED");
    const source = await getSource(ctx, args, revision.sourceId);
    if (!source.revision || !source.sourceDate || !source.citation)
      throw new Error("SOURCE_METADATA_REQUIRED");
    if (source.status !== "available" || !source.check)
      throw new Error("SOURCE_NOT_VERIFIED");
    if (approvals.length >= 200) throw new Error("RECORD_LIMIT_REACHED");
    return ctx.db.insert("projectSpecApprovals", {
      firmId: args.firmId,
      projectId: args.projectId,
      equipmentId: args.equipmentId,
      field: revision.field,
      revisionId: args.revisionId,
      previousApprovalId: current?._id,
      sourceCheckId: source.check._id,
      reason: text(args.reason, 500, true)!,
      reviewedBy: identity.subject,
      reviewedByLabel: identity.name || identity.email || "Authorized reviewer",
      reviewedAt: Date.now(),
    });
  },
});
const checkResult = v.object({
  ...schema.tables.projectSourceChecks.validator.fields,
  _id: v.id("projectSourceChecks"),
  _creationTime: v.number(),
});
const sourceResult = v.object({
  ...schema.tables.projectSources.validator.fields,
  _id: v.id("projectSources"),
  _creationTime: v.number(),
  status: sourceStatus,
  check: v.union(checkResult, v.null()),
});
const approvalResult = v.object({
  ...schema.tables.projectSpecApprovals.validator.fields,
  _id: v.id("projectSpecApprovals"),
  _creationTime: v.number(),
});
const revisionResult = v.object({
  ...schema.tables.projectSpecRevisions.validator.fields,
  _id: v.id("projectSpecRevisions"),
  _creationTime: v.number(),
  approval: v.optional(approvalResult),
  source: v.optional(sourceResult),
  status: v.union(
    v.literal("current"),
    v.literal("superseded"),
    v.literal("proposed"),
    v.literal("unverified"),
  ),
  sourceNeedsReview: v.boolean(),
});

export const get = query({
  args: equipmentScope,
  returns: v.object({
    canReview: v.boolean(),
    sources: v.array(sourceResult),
    revisions: v.array(revisionResult),
    current: v.array(revisionResult),
  }),
  handler: async (ctx, args) => {
    const { reviewer } = await equipmentAccess(ctx, args, "view");
    const sources = bounded(
      await ctx.db
        .query("projectSources")
        .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
        .take(201),
    );
    const sourceDetails = await Promise.all(
      sources.map((s) => getSource(ctx, args, s._id)),
    );
    const bySource = new Map(sourceDetails.map((s) => [s._id, s]));
    const revisions = bounded(
      await ctx.db
        .query("projectSpecRevisions")
        .withIndex("by_equipment", (q) => q.eq("equipmentId", args.equipmentId))
        .order("desc")
        .take(201),
    );
    const approvals = bounded(
      await ctx.db
        .query("projectSpecApprovals")
        .withIndex("by_equipment", (q) => q.eq("equipmentId", args.equipmentId))
        .order("desc")
        .take(201),
    );
    const latest = new Map<string, Doc<"projectSpecApprovals">>();
    for (const a of approvals) if (!latest.has(a.field)) latest.set(a.field, a);
    const items = revisions.map((row) => {
      const approval = approvals.find((a) => a.revisionId === row._id);
      const source = row.sourceId ? bySource.get(row.sourceId) : undefined;
      const status = approval
        ? latest.get(row.field)?.revisionId === row._id
          ? ("current" as const)
          : ("superseded" as const)
        : source
          ? ("proposed" as const)
          : ("unverified" as const);
      return {
        ...row,
        approval,
        source,
        status,
        sourceNeedsReview: !source || source.status !== "available",
      };
    });
    return {
      canReview: reviewer,
      sources: sourceDetails,
      revisions: items,
      current: items.filter((r) => r.status === "current"),
    };
  },
});

/**
 * Field names and values already used in this project, so people pick an
 * existing name ("cooling capacity") or value ("N+1") instead of retyping a
 * near-duplicate. Suggestions only; any value can still be entered.
 */
export const vocabulary = query({
  args: { firmId: v.id("firms"), projectId: v.id("projects") },
  returns: v.array(
    v.object({
      field: v.string(),
      valueType: valueTypeValidator,
      unit: v.optional(v.string()),
      values: v.array(v.string()),
    }),
  ),
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "view");
    const revisions = await ctx.db
      .query("projectSpecRevisions")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .take(2000);
    const byField = new Map<
      string,
      { valueType: ValueType; unit?: string; values: Set<string> }
    >();
    for (const revision of revisions) {
      if (revision.firmId !== args.firmId) continue;
      let entry = byField.get(revision.field);
      if (!entry) {
        entry = {
          valueType: revision.valueType,
          unit: revision.unit,
          values: new Set(),
        };
        byField.set(revision.field, entry);
      }
      if (
        (revision.valueType === "text" || revision.valueType === "date") &&
        entry.values.size < 25
      )
        entry.values.add(String(revision.value));
    }
    return [...byField.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(0, 200)
      .map(([field, entry]) => ({
        field,
        valueType: entry.valueType,
        unit: entry.unit,
        values: [...entry.values].sort(),
      }));
  },
});
