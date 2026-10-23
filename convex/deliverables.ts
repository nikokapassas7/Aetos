import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { requireFirmRole } from "./access";

async function requireVisitRead(
  ctx: Parameters<typeof requireFirmRole>[0],
  firmId: Id<"firms">,
  visitId: Id<"siteVisits">,
) {
  const access = await requireFirmRole(ctx, firmId, [
    "owner",
    "admin",
    "engineer",
  ]);
  const visit = await ctx.db.get(visitId);
  if (
    !visit ||
    visit.firmId !== firmId ||
    (access.membership.role === "engineer" &&
      visit.leadSubject !== access.identity.subject)
  )
    throw new Error("FORBIDDEN");
  return { ...access, visit };
}

async function requireLead(
  ctx: Parameters<typeof requireFirmRole>[0],
  firmId: Id<"firms">,
  visitId: Id<"siteVisits">,
) {
  const access = await requireFirmRole(ctx, firmId, ["engineer"]);
  const visit = await ctx.db.get(visitId);
  if (
    !visit ||
    visit.firmId !== firmId ||
    visit.leadSubject !== access.identity.subject
  )
    throw new Error("FORBIDDEN");
  return { ...access, visit };
}

export const createDraft = mutation({
  args: {
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    expectedRevision: v.number(),
    idempotencyKey: v.string(),
  },
  returns: v.object({
    packageId: v.id("deliverablePackages"),
    revision: v.number(),
    state: v.literal("draft"),
  }),
  handler: async (ctx, args) => {
    const { identity } = await requireLead(ctx, args.firmId, args.visitId);
    if (
      !args.idempotencyKey.trim() ||
      args.idempotencyKey.length > 100 ||
      !Number.isSafeInteger(args.expectedRevision) ||
      args.expectedRevision < 0
    )
      throw new Error("INVALID_DRAFT_REQUEST");

    const retried = await ctx.db
      .query("deliverablePackages")
      .withIndex("by_visit_and_idempotency", (q) =>
        q.eq("visitId", args.visitId).eq("idempotencyKey", args.idempotencyKey),
      )
      .unique();
    if (retried) {
      if (
        retried.firmId !== args.firmId ||
        retried.createdBy !== identity.subject
      )
        throw new Error("IDEMPOTENCY_KEY_REUSED");
      return {
        packageId: retried._id,
        revision: retried.revision,
        state: "draft" as const,
      };
    }

    const current = await ctx.db
      .query("deliverablePackages")
      .withIndex("by_visit_and_revision", (q) => q.eq("visitId", args.visitId))
      .order("desc")
      .first();
    if ((current?.revision ?? 0) !== args.expectedRevision)
      throw new Error("CONFLICT");

    const equipment = await ctx.db
      .query("equipment")
      .withIndex("by_visit", (q) => q.eq("visitId", args.visitId))
      .collect();
    const states = await ctx.db
      .query("equipmentFieldStates")
      .withIndex("by_visit", (q) => q.eq("visitId", args.visitId))
      .collect();
    const suggestions = await ctx.db
      .query("suggestions")
      .withIndex("by_visit", (q) => q.eq("visitId", args.visitId))
      .collect();
    const evidence = await ctx.db
      .query("evidence")
      .withIndex("by_visit", (q) => q.eq("visitId", args.visitId))
      .collect();
    const reviewedEvidence = evidence.filter(
      (item) =>
        item.firmId === args.firmId &&
        item.status === "reviewed" &&
        item.storageId,
    );
    const pendingSuggestionEquipment = new Set(
      suggestions
        .filter(
          (item) =>
            item.firmId === args.firmId && item.status === "unconfirmed",
        )
        .map((item) => item.equipmentId),
    );
    const rows = equipment
      .filter((item) => item.firmId === args.firmId)
      .sort((a, b) => a.sourceRowNumber - b.sourceRowNumber)
      .map((item) => {
        const evidenceIds = reviewedEvidence
          .filter((entry) => entry.equipmentId === item._id)
          .map((entry) => entry._id);
        return {
          equipmentId: item._id,
          ...(item.equipmentTag !== undefined
            ? { equipmentTag: item.equipmentTag }
            : {}),
          ...(item.description !== undefined
            ? { description: item.description }
            : {}),
          ...(item.location !== undefined ? { location: item.location } : {}),
          sourceRowNumber: item.sourceRowNumber,
          sourceHeaders: item.sourceHeaders,
          sourceValues: item.sourceValues,
          sourceEvidenceIds: evidenceIds,
          evidenceIds,
        };
      });

    const packageId = await ctx.db.insert("deliverablePackages", {
      firmId: args.firmId,
      visitId: args.visitId,
      revision: (current?.revision ?? 0) + 1,
      state: "draft",
      schedule: {
        rows: rows.map((row) => ({
          equipmentId: row.equipmentId,
          equipmentTag: row.equipmentTag,
          description: row.description,
          location: row.location,
          sourceRowNumber: row.sourceRowNumber,
          sourceHeaders: row.sourceHeaders,
          sourceValues: row.sourceValues,
          sourceEvidenceIds: row.sourceEvidenceIds,
        })),
      },
      report: {
        assets: rows.map((row) => ({
          equipmentId: row.equipmentId,
          ...(row.equipmentTag !== undefined
            ? { equipmentTag: row.equipmentTag }
            : {}),
          ...(row.description !== undefined
            ? { description: row.description }
            : {}),
          ...(row.location !== undefined ? { location: row.location } : {}),
          reconciliationStatus: pendingSuggestionEquipment.has(row.equipmentId)
            ? ("needs_review" as const)
            : states.some((state) => state.equipmentId === row.equipmentId)
              ? ("reviewed" as const)
              : ("imported" as const),
          observations: states
            .filter(
              (state) =>
                state.firmId === args.firmId &&
                state.equipmentId === row.equipmentId,
            )
            .map((state) => ({
              field: state.field,
              state: state.state,
              ...(state.value !== undefined ? { value: state.value } : {}),
              sourceEvidenceIds: state.sourceEvidenceIds,
            })),
          evidenceIds: row.evidenceIds,
        })),
        generalSiteComments: [],
      },
      idempotencyKey: args.idempotencyKey,
      createdBy: identity.subject,
      createdAt: Date.now(),
    });
    return {
      packageId,
      revision: (current?.revision ?? 0) + 1,
      state: "draft" as const,
    };
  },
});

export const getCurrent = query({
  args: { firmId: v.id("firms"), visitId: v.id("siteVisits") },
  returns: v.union(
    v.null(),
    v.object({
      packageId: v.id("deliverablePackages"),
      revision: v.number(),
      state: v.union(
        v.literal("draft"),
        v.literal("in_review"),
        v.literal("approved"),
        v.literal("published"),
      ),
      schedule: v.object({
        rows: v.array(
          v.object({
            equipmentId: v.id("equipment"),
            equipmentTag: v.optional(v.string()),
            description: v.optional(v.string()),
            location: v.optional(v.string()),
            sourceRowNumber: v.number(),
            sourceHeaders: v.array(v.string()),
            sourceValues: v.array(v.string()),
            sourceEvidenceIds: v.array(v.id("evidence")),
          }),
        ),
      }),
      report: v.object({
        assets: v.array(
          v.object({
            equipmentId: v.id("equipment"),
            equipmentTag: v.optional(v.string()),
            description: v.optional(v.string()),
            location: v.optional(v.string()),
            reconciliationStatus: v.union(
              v.literal("imported"),
              v.literal("reviewed"),
              v.literal("needs_review"),
            ),
            observations: v.array(
              v.object({
                field: v.union(
                  v.literal("equipmentTag"),
                  v.literal("description"),
                  v.literal("location"),
                ),
                state: v.union(
                  v.literal("observed"),
                  v.literal("not_observed"),
                  v.literal("confirmed_missing"),
                ),
                value: v.optional(v.string()),
                sourceEvidenceIds: v.array(v.id("evidence")),
              }),
            ),
            evidenceIds: v.array(v.id("evidence")),
          }),
        ),
        generalSiteComments: v.array(v.string()),
      }),
      createdAt: v.number(),
      createdBy: v.string(),
      approvedBy: v.optional(v.string()),
      approvedAt: v.optional(v.number()),
      publishedAt: v.optional(v.number()),
    }),
  ),
  handler: async (ctx, args) => {
    await requireVisitRead(ctx, args.firmId, args.visitId);
    const current = await ctx.db
      .query("deliverablePackages")
      .withIndex("by_visit_and_revision", (q) => q.eq("visitId", args.visitId))
      .order("desc")
      .first();
    if (!current || current.firmId !== args.firmId) return null;
    return {
      packageId: current._id,
      revision: current.revision,
      state: current.state,
      schedule: current.schedule,
      report: current.report,
      createdAt: current.createdAt,
      createdBy: current.createdBy,
      ...(current.approvedBy !== undefined
        ? { approvedBy: current.approvedBy }
        : {}),
      ...(current.approvedAt !== undefined
        ? { approvedAt: current.approvedAt }
        : {}),
      ...(current.publishedAt !== undefined
        ? { publishedAt: current.publishedAt }
        : {}),
    };
  },
});

async function getExpectedCurrentPackage(
  ctx: Parameters<typeof requireFirmRole>[0],
  args: {
    firmId: Id<"firms">;
    visitId: Id<"siteVisits">;
    packageId: Id<"deliverablePackages">;
    expectedRevision: number;
  },
) {
  const current = await ctx.db
    .query("deliverablePackages")
    .withIndex("by_visit_and_revision", (q) => q.eq("visitId", args.visitId))
    .order("desc")
    .first();
  if (
    !current ||
    current._id !== args.packageId ||
    current.firmId !== args.firmId ||
    current.revision !== args.expectedRevision
  )
    throw new Error("CONFLICT");
  return current;
}

export const submitForReview = mutation({
  args: {
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    packageId: v.id("deliverablePackages"),
    expectedRevision: v.number(),
  },
  returns: v.object({
    packageId: v.id("deliverablePackages"),
    revision: v.number(),
    state: v.literal("in_review"),
  }),
  handler: async (ctx, args) => {
    await requireLead(ctx, args.firmId, args.visitId);
    const current = await getExpectedCurrentPackage(ctx, args);
    if (current.state === "in_review")
      return {
        packageId: current._id,
        revision: current.revision,
        state: "in_review" as const,
      };
    if (current.state !== "draft") throw new Error("INVALID_TRANSITION");
    await ctx.db.patch(current._id, { state: "in_review" });
    return {
      packageId: current._id,
      revision: current.revision,
      state: "in_review" as const,
    };
  },
});

export const approve = mutation({
  args: {
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    packageId: v.id("deliverablePackages"),
    expectedRevision: v.number(),
  },
  returns: v.object({
    packageId: v.id("deliverablePackages"),
    revision: v.number(),
    state: v.literal("approved"),
  }),
  handler: async (ctx, args) => {
    const { identity } = await requireLead(ctx, args.firmId, args.visitId);
    const current = await getExpectedCurrentPackage(ctx, args);
    if (current.state === "approved")
      return {
        packageId: current._id,
        revision: current.revision,
        state: "approved" as const,
      };
    if (current.state !== "in_review") throw new Error("INVALID_TRANSITION");
    await ctx.db.patch(current._id, {
      state: "approved",
      approvedBy: identity.subject,
      approvedAt: Date.now(),
    });
    return {
      packageId: current._id,
      revision: current.revision,
      state: "approved" as const,
    };
  },
});

export const publish = mutation({
  args: {
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    packageId: v.id("deliverablePackages"),
    expectedRevision: v.number(),
    idempotencyKey: v.string(),
  },
  returns: v.object({
    packageId: v.id("deliverablePackages"),
    revision: v.number(),
    state: v.literal("published"),
  }),
  handler: async (ctx, args) => {
    await requireLead(ctx, args.firmId, args.visitId);
    if (!args.idempotencyKey.trim() || args.idempotencyKey.length > 100)
      throw new Error("INVALID_IDEMPOTENCY_KEY");
    const current = await getExpectedCurrentPackage(ctx, args);
    if (current.state === "published") {
      if (current.publishIdempotencyKey !== args.idempotencyKey)
        throw new Error("INVALID_TRANSITION");
      return {
        packageId: current._id,
        revision: current.revision,
        state: "published" as const,
      };
    }
    if (
      current.state !== "approved" ||
      !current.approvedBy ||
      !current.approvedAt
    )
      throw new Error("INVALID_TRANSITION");
    const publishedAt = Date.now();
    await ctx.db.patch(current._id, {
      state: "published",
      publishedAt,
      publishIdempotencyKey: args.idempotencyKey,
    });
    return {
      packageId: current._id,
      revision: current.revision,
      state: "published" as const,
    };
  },
});
