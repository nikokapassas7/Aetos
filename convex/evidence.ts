import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireFirmRole } from "./access";

export const MAX_EVIDENCE_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];
export const ORPHAN_GRACE_PERIOD_MS = 24 * 60 * 60 * 1000;
const UPLOAD_INTENT_MATCH_WINDOW_MS = 15 * 60 * 1000;
const ORPHAN_SCAN_LIMIT = 500;

async function requireVisitAccess(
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

export const listForVisit = query({
  args: { firmId: v.id("firms"), visitId: v.id("siteVisits") },
  handler: async (ctx, { firmId, visitId }) => {
    await requireVisitAccess(ctx, firmId, visitId);
    return await ctx.db
      .query("evidence")
      .withIndex("by_visit", (q) => q.eq("visitId", visitId))
      .collect();
  },
});

export const beginUpload = mutation({
  args: {
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    clientUploadId: v.string(),
    sourceName: v.string(),
    contentType: v.string(),
    size: v.number(),
  },
  handler: async (ctx, args) => {
    const { identity } = await requireVisitAccess(
      ctx,
      args.firmId,
      args.visitId,
    );
    if (!args.clientUploadId || args.clientUploadId.length > 100)
      throw new Error("INVALID_UPLOAD_ID");
    if (!args.sourceName.trim() || args.sourceName.length > 255)
      throw new Error("INVALID_FILE_NAME");
    if (!ALLOWED_TYPES.includes(args.contentType))
      throw new Error("UNSUPPORTED_FILE_TYPE");
    if (
      !Number.isSafeInteger(args.size) ||
      args.size <= 0 ||
      args.size > MAX_EVIDENCE_BYTES
    )
      throw new Error("INVALID_FILE_SIZE");
    let evidence = await ctx.db
      .query("evidence")
      .withIndex("by_visit_and_client_upload", (q) =>
        q.eq("visitId", args.visitId).eq("clientUploadId", args.clientUploadId),
      )
      .unique();
    if (evidence && evidence.status !== "pending")
      return { evidenceId: evidence._id, uploadUrl: null };
    if (evidence && evidence.uploadedBy !== identity.subject)
      throw new Error("FORBIDDEN");
    if (
      evidence &&
      (evidence.sourceName !== args.sourceName.trim() ||
        evidence.contentType !== args.contentType ||
        evidence.size !== args.size)
    )
      throw new Error("UPLOAD_RETRY_MISMATCH");
    if (!evidence) {
      const createdAt = Date.now();
      const evidenceId = await ctx.db.insert("evidence", {
        firmId: args.firmId,
        visitId: args.visitId,
        clientUploadId: args.clientUploadId,
        uploadedBy: identity.subject,
        sourceName: args.sourceName.trim(),
        contentType: args.contentType,
        size: args.size,
        status: "pending",
        pendingStorageIds: [],
        associationHistory: [],
        createdAt,
      });
      evidence = await ctx.db.get(evidenceId);
    }
    return {
      evidenceId: evidence!._id,
      uploadUrl: await ctx.storage.generateUploadUrl(),
    };
  },
});

export const recordPendingUpload = mutation({
  args: {
    firmId: v.id("firms"),
    evidenceId: v.id("evidence"),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, { firmId, evidenceId, storageId }) => {
    const evidence = await ctx.db.get(evidenceId);
    if (!evidence || evidence.firmId !== firmId)
      throw new Error("EVIDENCE_NOT_FOUND");
    await requireVisitAccess(ctx, firmId, evidence.visitId);
    if (evidence.status !== "pending") {
      if (evidence.storageId === storageId) return;
      throw new Error("EVIDENCE_ALREADY_FINALIZED");
    }
    const metadata = await ctx.db.system.get("_storage", storageId);
    if (
      !metadata ||
      metadata.size !== evidence.size ||
      (metadata.contentType != null &&
        metadata.contentType !== evidence.contentType)
    )
      throw new Error("UPLOAD_NOT_CONFIRMED");
    const pendingStorageIds = evidence.pendingStorageIds ?? [];
    if (!pendingStorageIds.includes(storageId)) {
      await ctx.db.patch(evidenceId, {
        pendingStorageIds: [...pendingStorageIds, storageId],
      });
    }
  },
});

export const finalizeUpload = mutation({
  args: {
    firmId: v.id("firms"),
    evidenceId: v.id("evidence"),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, { firmId, evidenceId, storageId }) => {
    const evidence = await ctx.db.get(evidenceId);
    if (!evidence || evidence.firmId !== firmId)
      throw new Error("EVIDENCE_NOT_FOUND");
    await requireVisitAccess(ctx, firmId, evidence.visitId);
    if (evidence.status !== "pending") {
      if (evidence.storageId === storageId) return { status: evidence.status };
      throw new Error("EVIDENCE_ALREADY_FINALIZED");
    }
    const pendingStorageIds = evidence.pendingStorageIds ?? [];
    if (!pendingStorageIds.includes(storageId))
      throw new Error("UPLOAD_NOT_REGISTERED");
    const metadata = await ctx.db.system.get("_storage", storageId);
    if (
      !metadata ||
      metadata.size !== evidence.size ||
      (metadata.contentType != null &&
        metadata.contentType !== evidence.contentType)
    )
      throw new Error("UPLOAD_NOT_CONFIRMED");
    await ctx.db.patch(evidenceId, {
      storageId,
      pendingStorageIds: [],
      status: "uploaded",
      uploadedAt: Date.now(),
    });
    for (const orphanId of pendingStorageIds) {
      if (orphanId !== storageId) await ctx.storage.delete(orphanId);
    }
    return { status: "uploaded" as const };
  },
});

export const setAssociation = mutation({
  args: {
    firmId: v.id("firms"),
    evidenceId: v.id("evidence"),
    equipmentId: v.optional(v.id("equipment")),
    projectEquipmentId: v.optional(v.id("projectEquipment")),
    locationLabel: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const evidence = await ctx.db.get(args.evidenceId);
    if (!evidence || evidence.firmId !== args.firmId)
      throw new Error("EVIDENCE_NOT_FOUND");
    const { identity } = await requireVisitAccess(
      ctx,
      args.firmId,
      evidence.visitId,
    );
    if (evidence.status === "pending") throw new Error("EVIDENCE_NOT_UPLOADED");
    const locationLabel = args.locationLabel?.trim();
    if (locationLabel && locationLabel.length > 200)
      throw new Error("INVALID_LOCATION");
    if (args.equipmentId) {
      const equipment = await ctx.db.get(args.equipmentId);
      if (
        !equipment ||
        equipment.firmId !== args.firmId ||
        equipment.visitId !== evidence.visitId
      )
        throw new Error("EQUIPMENT_NOT_FOUND");
    }
    if (args.projectEquipmentId) {
      // Only equipment of the project this visit belongs to.
      const projectEquipment = await ctx.db.get(args.projectEquipmentId);
      const visit = await ctx.db.get(evidence.visitId);
      if (
        !projectEquipment ||
        !visit ||
        projectEquipment.firmId !== args.firmId ||
        projectEquipment.projectId !== visit.projectId
      )
        throw new Error("EQUIPMENT_NOT_FOUND");
    }
    const changedAt = Date.now();
    await ctx.db.patch(args.evidenceId, {
      equipmentId: args.equipmentId,
      projectEquipmentId: args.projectEquipmentId,
      locationLabel: locationLabel || undefined,
      associationHistory: [
        ...evidence.associationHistory,
        {
          actor: identity.subject,
          changedAt,
          ...(args.equipmentId ? { equipmentId: args.equipmentId } : {}),
          ...(args.projectEquipmentId
            ? { projectEquipmentId: args.projectEquipmentId }
            : {}),
          ...(locationLabel ? { locationLabel } : {}),
        },
      ],
    });
    return { changedAt };
  },
});

export const markReviewed = mutation({
  args: { firmId: v.id("firms"), evidenceId: v.id("evidence") },
  handler: async (ctx, { firmId, evidenceId }) => {
    const evidence = await ctx.db.get(evidenceId);
    if (!evidence || evidence.firmId !== firmId)
      throw new Error("EVIDENCE_NOT_FOUND");
    const { identity } = await requireVisitAccess(
      ctx,
      firmId,
      evidence.visitId,
    );
    if (evidence.status === "pending") throw new Error("EVIDENCE_NOT_UPLOADED");
    if (evidence.status !== "reviewed")
      await ctx.db.patch(evidenceId, {
        status: "reviewed",
        reviewedAt: Date.now(),
        reviewedBy: identity.subject,
      });
  },
});

export const authorizeDownload = internalQuery({
  args: { evidenceId: v.id("evidence"), subject: v.string() },
  handler: async (ctx, { evidenceId, subject }) => {
    const evidence = await ctx.db.get(evidenceId);
    if (!evidence || evidence.status === "pending" || !evidence.storageId)
      return null;
    const membership = await ctx.db
      .query("memberships")
      .withIndex("by_firm_and_subject", (q) =>
        q.eq("firmId", evidence.firmId).eq("subject", subject),
      )
      .unique();
    const visit = await ctx.db.get(evidence.visitId);
    if (
      !membership ||
      membership.status !== "active" ||
      !visit ||
      visit.firmId !== evidence.firmId
    )
      return null;
    if (membership.role === "engineer" && visit.leadSubject !== subject)
      return null;
    return {
      storageId: evidence.storageId,
      contentType: evidence.contentType,
      sourceName: evidence.sourceName,
    };
  },
});

/**
 * Daily maintenance for uploads whose bytes reached storage but whose storage
 * ID never made it back to the browser. Only old objects that match an old,
 * still-pending evidence upload intent are eligible; all IDs referenced by
 * any evidence record are protected.
 */
export const cleanupOrphanedUploads = internalMutation({
  args: { asOf: v.optional(v.number()) },
  handler: async (ctx, { asOf }) => {
    const now = asOf ?? Date.now();
    const cutoff = now - ORPHAN_GRACE_PERIOD_MS;
    const storageFiles = await ctx.db.system
      .query("_storage")
      .order("desc")
      .take(ORPHAN_SCAN_LIMIT);
    const evidence = await ctx.db.query("evidence").collect();
    const referenced = new Set<string>();
    const pending = evidence.filter((item) => item.status === "pending");
    for (const item of evidence) {
      if (item.storageId) referenced.add(item.storageId);
      for (const storageId of item.pendingStorageIds ?? [])
        referenced.add(storageId);
    }

    let deleted = 0;
    for (const file of storageFiles) {
      if (file._creationTime >= cutoff || referenced.has(file._id)) continue;
      const matchingAbandonedIntents = pending.filter(
        (item) =>
          item.createdAt < cutoff &&
          item.size === file.size &&
          (!file.contentType || item.contentType === file.contentType) &&
          file._creationTime >= item.createdAt &&
          file._creationTime - item.createdAt <= UPLOAD_INTENT_MATCH_WINDOW_MS,
      );
      if (matchingAbandonedIntents.length === 1) {
        await ctx.storage.delete(file._id);
        deleted += 1;
      }
    }
    return { scanned: storageFiles.length, deleted };
  },
});
