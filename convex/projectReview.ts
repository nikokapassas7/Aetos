import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireProjectAccess } from "./access";
import { logEvent } from "./projectDelivery";
import { deliverableIn, labelOf, text } from "./projectShared";

// Output review (INC-008). An owner submits a specific revision; the assigned
// deliverable reviewer accepts or returns it.

const projectScope = { firmId: v.id("firms"), projectId: v.id("projects") };
const MAX_LISTED = 200;
const MAX_FILE_BYTES = 100 * 1024 * 1024;
const MAX_COMMENTS = 500;

// Upload URL for a deliverable's next revision file. Only someone who may
// submit gets one; the file is attached when the revision is submitted.
export const generateUploadUrl = mutation({
  args: { ...projectScope, deliverableId: v.id("projectDeliverables") },
  returns: v.string(),
  handler: async (ctx, args) => {
    const deliverable = await deliverableIn(ctx, args, args.deliverableId);
    const actor = await actorFor(ctx, args, deliverable);
    if (!actor.isOwner && !actor.authority) throw new Error("FORBIDDEN");
    return ctx.storage.generateUploadUrl();
  },
});

export const addComment = mutation({
  args: {
    ...projectScope,
    deliverableId: v.id("projectDeliverables"),
    body: v.string(),
  },
  returns: v.id("projectDeliverableComments"),
  handler: async (ctx, args) => {
    const deliverable = await deliverableIn(ctx, args, args.deliverableId);
    const actor = await actorFor(ctx, args, deliverable);
    const existing = await ctx.db
      .query("projectDeliverableComments")
      .withIndex("by_deliverable", (q) =>
        q.eq("deliverableId", deliverable._id),
      )
      .take(MAX_COMMENTS);
    if (existing.length >= MAX_COMMENTS)
      throw new Error("RECORD_LIMIT_REACHED");
    return ctx.db.insert("projectDeliverableComments", {
      firmId: args.firmId,
      projectId: args.projectId,
      deliverableId: deliverable._id,
      body: text(args.body, 2000, true)!,
      authorSubject: actor.identity.subject,
      authorLabel: labelOf(actor.identity),
      createdAt: Date.now(),
    });
  },
});

async function actorFor(
  ctx: QueryCtx,
  scope: { firmId: Id<"firms">; projectId: Id<"projects"> },
  deliverable: Doc<"projectDeliverables">,
) {
  const access = await requireProjectAccess(
    ctx,
    scope.firmId,
    scope.projectId,
    "view",
  );
  const authority = access.reviewer || access.manager;
  return {
    ...access,
    isOwner: deliverable.ownerSubject === access.identity.subject,
    isReviewer: deliverable.reviewerSubject === access.identity.subject,
    authority,
  };
}

export const submit = mutation({
  args: {
    ...projectScope,
    deliverableId: v.id("projectDeliverables"),
    revisionLabel: v.string(),
    // A document number or link. Optional when a file is attached.
    documentRef: v.optional(v.string()),
    file: v.optional(
      v.object({ storageId: v.id("_storage"), name: v.string() }),
    ),
    note: v.optional(v.string()),
    // The newest revision number the submitter has seen (0 for none).
    expectedSeq: v.number(),
  },
  returns: v.id("projectDeliverableSubmissions"),
  handler: async (ctx, args) => {
    const deliverable = await deliverableIn(ctx, args, args.deliverableId);
    const actor = await actorFor(ctx, args, deliverable);
    if (!actor.isOwner && !actor.authority) throw new Error("FORBIDDEN");
    const status = deliverable.workStatus ?? "not_started";
    if (status === "submitted") throw new Error("ALREADY_SUBMITTED");
    if (status === "accepted") throw new Error("DELIVERABLE_COMPLETED");
    if (!deliverable.reviewerSubject) throw new Error("NO_REVIEWER");
    const earlier = await ctx.db
      .query("projectDeliverableSubmissions")
      .withIndex("by_deliverable", (q) =>
        q.eq("deliverableId", deliverable._id),
      )
      .take(201);
    const seq = earlier.reduce((max, row) => Math.max(max, row.seq), 0);
    if (seq !== args.expectedSeq) throw new Error("CONFLICT");
    const revisionLabel = text(args.revisionLabel, 50, true)!;
    let file:
      | {
          fileId: Id<"_storage">;
          fileName: string;
          fileSize: number;
          fileType?: string;
        }
      | undefined;
    if (args.file) {
      const metadata = await ctx.db.system.get("_storage", args.file.storageId);
      if (!metadata) throw new Error("FILE_NOT_FOUND");
      if (metadata.size > MAX_FILE_BYTES) throw new Error("FILE_TOO_LARGE");
      if (earlier.some((row) => row.fileId === args.file!.storageId))
        throw new Error("FILE_ALREADY_USED");
      file = {
        fileId: args.file.storageId,
        fileName: text(args.file.name, 200, true)!,
        fileSize: metadata.size,
        fileType: metadata.contentType,
      };
    }
    const documentRef = text(args.documentRef, 500) ?? file?.fileName;
    if (!documentRef) throw new Error("DOCUMENT_REQUIRED");
    const id = await ctx.db.insert("projectDeliverableSubmissions", {
      firmId: args.firmId,
      projectId: args.projectId,
      deliverableId: deliverable._id,
      seq: seq + 1,
      revisionLabel,
      documentRef,
      ...file,
      note: text(args.note, 500),
      status: "submitted",
      submittedBy: actor.identity.subject,
      submittedByLabel: labelOf(actor.identity),
      submittedAt: Date.now(),
    });
    await ctx.db.patch(deliverable._id, {
      workStatus: "submitted",
      updatedAt: Date.now(),
    });
    await logEvent(ctx, deliverable, "submitted", actor.identity, {
      to: revisionLabel,
    });
    return id;
  },
});

// The assigned reviewer accepts or returns a submitted revision. A returned
// revision needs a comment. A second decision on the same revision is refused.
export const decide = mutation({
  args: {
    ...projectScope,
    submissionId: v.id("projectDeliverableSubmissions"),
    action: v.union(v.literal("accept"), v.literal("return")),
    comment: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const submission = await ctx.db.get(args.submissionId);
    if (
      !submission ||
      submission.firmId !== args.firmId ||
      submission.projectId !== args.projectId
    )
      throw new Error("FORBIDDEN");
    const deliverable = await deliverableIn(
      ctx,
      args,
      submission.deliverableId,
    );
    const actor = await actorFor(ctx, args, deliverable);
    if (!actor.isReviewer) throw new Error("FORBIDDEN");
    if (submission.submittedBy === actor.identity.subject)
      throw new Error("SELF_REVIEW");
    if (submission.status !== "submitted") throw new Error("NOT_PENDING");
    const comment = text(args.comment, 1000, args.action === "return");
    const now = Date.now();
    if (args.action === "accept") {
      // Earlier accepted revisions stay on record as superseded.
      const earlier = await ctx.db
        .query("projectDeliverableSubmissions")
        .withIndex("by_deliverable", (q) =>
          q.eq("deliverableId", deliverable._id),
        )
        .take(201);
      for (const row of earlier)
        if (row.status === "accepted")
          await ctx.db.patch(row._id, { status: "superseded" });
    }
    await ctx.db.patch(submission._id, {
      status: args.action === "accept" ? "accepted" : "returned",
      decidedBy: actor.identity.subject,
      decidedByLabel: labelOf(actor.identity),
      decidedAt: now,
      decisionComment: comment,
    });
    await ctx.db.patch(deliverable._id, {
      workStatus: args.action === "accept" ? "accepted" : "returned",
      updatedAt: now,
    });
    await logEvent(
      ctx,
      deliverable,
      args.action === "accept" ? "accepted" : "returned",
      actor.identity,
      { to: submission.revisionLabel, reason: comment },
    );
    return null;
  },
});

// Reopens an accepted deliverable for a new revision. The accepted revision
// stays on record; the deliverable is not accepted again until a new one is.
export const startRevision = mutation({
  args: {
    ...projectScope,
    deliverableId: v.id("projectDeliverables"),
    reason: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const deliverable = await deliverableIn(ctx, args, args.deliverableId);
    const actor = await actorFor(ctx, args, deliverable);
    if (!actor.isOwner && !actor.authority) throw new Error("FORBIDDEN");
    if (deliverable.workStatus !== "accepted") throw new Error("NOT_ACCEPTED");
    await ctx.db.patch(deliverable._id, {
      workStatus: "in_progress",
      updatedAt: Date.now(),
    });
    await logEvent(ctx, deliverable, "revision_started", actor.identity, {
      reason: text(args.reason, 500, true),
    });
    return null;
  },
});

export const forDeliverable = query({
  args: { ...projectScope, deliverableId: v.id("projectDeliverables") },
  handler: async (ctx, args) => {
    const deliverable = await deliverableIn(ctx, args, args.deliverableId);
    const actor = await actorFor(ctx, args, deliverable);
    const submissions = await ctx.db
      .query("projectDeliverableSubmissions")
      .withIndex("by_deliverable", (q) =>
        q.eq("deliverableId", deliverable._id),
      )
      .order("desc")
      .take(MAX_LISTED);
    const withFiles = [];
    for (const row of submissions)
      withFiles.push({
        ...row,
        fileUrl: row.fileId ? await ctx.storage.getUrl(row.fileId) : null,
      });
    const comments = await ctx.db
      .query("projectDeliverableComments")
      .withIndex("by_deliverable", (q) =>
        q.eq("deliverableId", deliverable._id),
      )
      .order("desc")
      .take(MAX_LISTED);
    const events = await ctx.db
      .query("projectDeliverableEvents")
      .withIndex("by_deliverable", (q) =>
        q.eq("deliverableId", deliverable._id),
      )
      .order("desc")
      .take(MAX_LISTED);
    return {
      comments,
      events,
      viewer: actor.identity.subject,
      canSubmit: actor.isOwner || actor.authority,
      canDecide: actor.isReviewer,
      latestSeq: submissions.reduce((max, row) => Math.max(max, row.seq), 0),
      submissions: withFiles,
    };
  },
});
