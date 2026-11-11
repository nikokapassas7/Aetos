import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireProjectAccess } from "./access";

export const MAX_LENGTHS = {
  equipmentTag: 64,
  discipline: 80,
  equipmentType: 120,
  description: 500,
  buildingArea: 120,
  room: 120,
  system: 120,
  location: 160,
} as const;

const equipmentArgs = {
  firmId: v.id("firms"),
  projectId: v.id("projects"),
  equipmentTag: v.optional(v.string()),
  discipline: v.optional(v.string()),
  equipmentType: v.optional(v.string()),
  description: v.optional(v.string()),
  buildingArea: v.optional(v.string()),
  room: v.optional(v.string()),
  system: v.optional(v.string()),
  location: v.optional(v.string()),
};

export function normalizeEquipmentFields(
  values: Partial<Record<keyof typeof MAX_LENGTHS, string | undefined>>,
) {
  const result: Record<string, string | undefined> = {};
  for (const [field, maxLength] of Object.entries(MAX_LENGTHS)) {
    const value = values[field as keyof typeof MAX_LENGTHS]?.trim();
    if (value && value.length > maxLength)
      throw new Error("INVALID_EQUIPMENT_DETAILS");
    if (value) result[field] = value;
  }
  if (!result.equipmentType && !result.description)
    throw new Error("EQUIPMENT_DETAILS_REQUIRED");
  return result;
}

export function getMissingFields(record: {
  equipmentType?: string;
  description?: string;
  discipline?: string;
  room?: string;
  location?: string;
  system?: string;
}) {
  const missingFields: string[] = [];
  if (!record.equipmentType && !record.description)
    missingFields.push("Equipment type or description");
  if (!record.discipline) missingFields.push("Discipline");
  if (!record.room && !record.location) missingFields.push("Room or location");
  if (!record.system) missingFields.push("System");
  return missingFields;
}

export const list = query({
  args: { firmId: v.id("firms"), projectId: v.id("projects") },
  handler: async (ctx, { firmId, projectId }) => {
    await requireProjectAccess(ctx, firmId, projectId, "view");
    const records = await ctx.db
      .query("projectEquipment")
      .withIndex("by_firm_and_project", (q) =>
        q.eq("firmId", firmId).eq("projectId", projectId),
      )
      .order("asc")
      .take(500);
    return records.map((record) => {
      const missingFields = getMissingFields(record);
      return {
        ...record,
        incomplete: missingFields.length > 0,
        missingFields,
      };
    });
  },
});

export const create = mutation({
  args: equipmentArgs,
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const fields = normalizeEquipmentFields(args);
    const now = Date.now();
    const equipmentId = await ctx.db.insert("projectEquipment", {
      firmId: args.firmId,
      projectId: args.projectId,
      ...fields,
      createdBy: identity.subject,
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("projectEquipmentEvents", {
      firmId: args.firmId,
      projectId: args.projectId,
      equipmentId,
      action: "created",
      actor: identity.subject,
      occurredAt: now,
    });
    const record = await ctx.db.get(equipmentId);
    if (!record) throw new Error("EQUIPMENT_CREATION_FAILED");
    const missingFields = getMissingFields(record);
    return {
      equipmentId,
      incomplete: missingFields.length > 0,
      missingFields,
    };
  },
});

/**
 * An equipment item is a draft until anything about it has been approved or
 * sent for review. A draft's register details (tag, room, system...) can be
 * edited directly; after that they change only through change review.
 * Specification values always go through review, draft or not.
 */
async function draftState(ctx: QueryCtx, equipmentId: Id<"projectEquipment">) {
  const approval = await ctx.db
    .query("projectSpecApprovals")
    .withIndex("by_equipment", (q) => q.eq("equipmentId", equipmentId))
    .first();
  if (approval) return { editable: false, reason: "approved" as const };
  const proposals = await ctx.db
    .query("projectChangeProposals")
    .withIndex("by_equipment", (q) => q.eq("equipmentId", equipmentId))
    .take(200);
  if (proposals.some((proposal) => proposal.status === "approved"))
    return { editable: false, reason: "approved" as const };
  if (
    proposals.some(
      (proposal) =>
        proposal.status === "pending" || proposal.status === "returned",
    )
  )
    return { editable: false, reason: "in_review" as const };
  return { editable: true, reason: "draft" as const };
}

async function equipmentInProject(
  ctx: QueryCtx,
  firmId: Id<"firms">,
  projectId: Id<"projects">,
  equipmentId: Id<"projectEquipment">,
) {
  const record = await ctx.db.get(equipmentId);
  if (!record || record.firmId !== firmId || record.projectId !== projectId)
    throw new Error("NOT_FOUND");
  return record;
}

export const editState = query({
  args: {
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    equipmentId: v.id("projectEquipment"),
  },
  returns: v.object({
    editable: v.boolean(),
    canEdit: v.boolean(),
    reason: v.union(
      v.literal("draft"),
      v.literal("approved"),
      v.literal("in_review"),
    ),
  }),
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "view");
    await equipmentInProject(
      ctx,
      args.firmId,
      args.projectId,
      args.equipmentId,
    );
    let canEdit = true;
    try {
      await requireProjectAccess(ctx, args.firmId, args.projectId, "edit");
    } catch {
      canEdit = false;
    }
    return { ...(await draftState(ctx, args.equipmentId)), canEdit };
  },
});

export const editDraft = mutation({
  args: { ...equipmentArgs, equipmentId: v.id("projectEquipment") },
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const record = await equipmentInProject(
      ctx,
      args.firmId,
      args.projectId,
      args.equipmentId,
    );
    const state = await draftState(ctx, args.equipmentId);
    if (!state.editable) throw new Error("REVIEW_REQUIRED");
    const fields = normalizeEquipmentFields(args);
    const changes: { field: string; before?: string; after?: string }[] = [];
    const patch: Record<string, string | undefined> = {};
    for (const field of Object.keys(
      MAX_LENGTHS,
    ) as (keyof typeof MAX_LENGTHS)[]) {
      const before = record[field];
      const after = fields[field];
      if ((before ?? "") !== (after ?? "")) {
        changes.push({ field, before, after });
        patch[field] = after;
      }
    }
    if (changes.length === 0) return { changed: 0 };
    const now = Date.now();
    await ctx.db.patch(args.equipmentId, { ...patch, updatedAt: now });
    await ctx.db.insert("projectEquipmentEvents", {
      firmId: args.firmId,
      projectId: args.projectId,
      equipmentId: args.equipmentId,
      action: "draft_edited",
      changes,
      actor: identity.subject,
      occurredAt: now,
    });
    return { changed: changes.length };
  },
});
