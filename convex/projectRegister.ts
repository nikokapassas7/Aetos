import { v } from "convex/values";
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
