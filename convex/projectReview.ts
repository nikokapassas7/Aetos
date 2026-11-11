import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireProjectAccess, subjectHasProjectAccess } from "./access";
import { logEvent } from "./projectDelivery";
import {
  dateChecked,
  deliverableIn,
  impactStatus,
  labelOf,
  text,
} from "./projectImpact";

// Output review, blockers and stage readiness (INC-008). An owner submits a
// specific revision; the assigned reviewer accepts or returns it. Readiness is
// a summary of configured gates for a person to read, never a sign-off.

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
  const authority = access.reviewer || access.membership.role !== "engineer";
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

export const setRequired = mutation({
  args: {
    ...projectScope,
    deliverableId: v.id("projectDeliverables"),
    required: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const deliverable = await deliverableIn(ctx, args, args.deliverableId);
    if ((deliverable.required ?? true) === args.required) return null;
    await ctx.db.patch(deliverable._id, { required: args.required });
    await logEvent(ctx, deliverable, "required_changed", identity, {
      from: String(deliverable.required ?? true),
      to: String(args.required),
    });
    return null;
  },
});

async function dependsOn(
  ctx: QueryCtx,
  projectId: Id<"projects">,
  from: Id<"projectDeliverables">,
  target: Id<"projectDeliverables">,
) {
  const edges = await ctx.db
    .query("projectDeliverableDependencies")
    .withIndex("by_project", (q) => q.eq("projectId", projectId))
    .take(2001);
  if (edges.length > 2000) throw new Error("RECORD_LIMIT_REACHED");
  const next = new Map<string, string[]>();
  for (const edge of edges)
    next.set(edge.deliverableId, [
      ...(next.get(edge.deliverableId) ?? []),
      edge.dependsOnId,
    ]);
  const seen = new Set<string>();
  const stack = [from as string];
  while (stack.length) {
    const node = stack.pop()!;
    if (node === target) return true;
    if (seen.has(node)) continue;
    seen.add(node);
    stack.push(...(next.get(node) ?? []));
  }
  return false;
}

export const addDependency = mutation({
  args: {
    ...projectScope,
    deliverableId: v.id("projectDeliverables"),
    dependsOnId: v.id("projectDeliverables"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const deliverable = await deliverableIn(ctx, args, args.deliverableId);
    const other = await deliverableIn(ctx, args, args.dependsOnId);
    if (deliverable._id === other._id) throw new Error("DEPENDENCY_CYCLE");
    const existing = await ctx.db
      .query("projectDeliverableDependencies")
      .withIndex("by_deliverable", (q) =>
        q.eq("deliverableId", deliverable._id),
      )
      .take(100);
    if (existing.some((row) => row.dependsOnId === other._id)) return null;
    // Adding "A needs B" closes a loop if B already needs A, directly or not.
    if (await dependsOn(ctx, args.projectId, other._id, deliverable._id))
      throw new Error("DEPENDENCY_CYCLE");
    await ctx.db.insert("projectDeliverableDependencies", {
      firmId: args.firmId,
      projectId: args.projectId,
      deliverableId: deliverable._id,
      dependsOnId: other._id,
      createdBy: identity.subject,
      createdAt: Date.now(),
    });
    return null;
  },
});

export const removeDependency = mutation({
  args: {
    ...projectScope,
    deliverableId: v.id("projectDeliverables"),
    dependsOnId: v.id("projectDeliverables"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "edit");
    await deliverableIn(ctx, args, args.deliverableId);
    const rows = await ctx.db
      .query("projectDeliverableDependencies")
      .withIndex("by_deliverable", (q) =>
        q.eq("deliverableId", args.deliverableId),
      )
      .take(100);
    for (const row of rows)
      if (
        row.dependsOnId === args.dependsOnId &&
        row.projectId === args.projectId
      )
        await ctx.db.delete(row._id);
    return null;
  },
});

export const raiseBlocker = mutation({
  args: {
    ...projectScope,
    deliverableId: v.id("projectDeliverables"),
    description: v.string(),
  },
  returns: v.id("projectDeliverableBlockers"),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    await deliverableIn(ctx, args, args.deliverableId);
    return ctx.db.insert("projectDeliverableBlockers", {
      firmId: args.firmId,
      projectId: args.projectId,
      deliverableId: args.deliverableId,
      description: text(args.description, 500, true)!,
      status: "open",
      raisedBy: identity.subject,
      raisedByLabel: labelOf(identity),
      raisedAt: Date.now(),
    });
  },
});

export const resolveBlocker = mutation({
  args: {
    ...projectScope,
    blockerId: v.id("projectDeliverableBlockers"),
    resolution: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const blocker = await ctx.db.get(args.blockerId);
    if (
      !blocker ||
      blocker.firmId !== args.firmId ||
      blocker.projectId !== args.projectId
    )
      throw new Error("FORBIDDEN");
    if (blocker.status === "resolved") return null;
    await ctx.db.patch(blocker._id, {
      status: "resolved",
      resolution: text(args.resolution, 500, true),
      resolvedBy: identity.subject,
      resolvedByLabel: labelOf(identity),
      resolvedAt: Date.now(),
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
    const edges = await ctx.db
      .query("projectDeliverableDependencies")
      .withIndex("by_deliverable", (q) =>
        q.eq("deliverableId", deliverable._id),
      )
      .take(100);
    const dependencies = [];
    for (const edge of edges) {
      const target = await ctx.db.get(edge.dependsOnId);
      if (target)
        dependencies.push({
          dependsOnId: target._id,
          title: target.title,
          workStatus: target.workStatus ?? "not_started",
        });
    }
    const blockers = await ctx.db
      .query("projectDeliverableBlockers")
      .withIndex("by_deliverable", (q) =>
        q.eq("deliverableId", deliverable._id),
      )
      .order("desc")
      .take(100);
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
      dependencies,
      blockers,
    };
  },
});

type Reason = {
  kind:
    | "not_accepted"
    | "overdue"
    | "blocker"
    | "dependency"
    | "impact"
    | "unassigned"
    | "reassign";
  text: string;
};

// Readiness per stage. "Ready" needs at least one required deliverable and
// every one accepted with nothing open against it. A stage with no required
// deliverables is "not configured", never ready.
export const readiness = query({
  args: { ...projectScope, today: v.string() },
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "view");
    const today = dateChecked(args.today)!;
    const stages = await ctx.db
      .query("projectStages")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(30);
    stages.sort((a, b) => a.order - b.order);
    const deliverables = await ctx.db
      .query("projectDeliverables")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(MAX_LISTED);
    const byId = new Map(deliverables.map((row) => [row._id as string, row]));
    const impacts = await impactStatus(ctx, args.projectId);
    const edges = await ctx.db
      .query("projectDeliverableDependencies")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(2000);
    const openBlockers = await ctx.db
      .query("projectDeliverableBlockers")
      .withIndex("by_project_and_status", (q) =>
        q.eq("projectId", args.projectId).eq("status", "open"),
      )
      .take(1000);
    const access = new Map<string, boolean>();
    const accessOf = async (subject: string | undefined) => {
      if (!subject) return true;
      if (!access.has(subject))
        access.set(
          subject,
          await subjectHasProjectAccess(
            ctx,
            args.firmId,
            args.projectId,
            subject,
          ),
        );
      return access.get(subject)!;
    };

    const result = [];
    for (const stage of stages) {
      const items = deliverables.filter(
        (row) => row.active && row.stageId === stage._id,
      );
      const required = items.filter((row) => row.required ?? true);
      const rows = [];
      for (const row of required) {
        const reasons: Reason[] = [];
        const status = row.workStatus ?? "not_started";
        if (status !== "accepted")
          reasons.push({
            kind: "not_accepted",
            text: `Output not accepted (${status.replace("_", " ")})`,
          });
        if (row.dueDate && row.dueDate < today && status !== "accepted")
          reasons.push({
            kind: "overdue",
            text: `Overdue since ${readableDay(row.dueDate)}`,
          });
        for (const blocker of openBlockers)
          if (blocker.deliverableId === row._id)
            reasons.push({
              kind: "blocker",
              text: `Blocker: ${blocker.description}`,
            });
        for (const edge of edges) {
          if (edge.deliverableId !== row._id) continue;
          const target = byId.get(edge.dependsOnId);
          if (target && (target.workStatus ?? "not_started") !== "accepted")
            reasons.push({
              kind: "dependency",
              text: `Waiting on “${target.title}” to be accepted`,
            });
        }
        const open = impacts.counts.get(row._id) ?? 0;
        if (open)
          reasons.push({
            kind: "impact",
            text: `${open} change impact${open === 1 ? "" : "s"} still need an answer`,
          });
        if (!row.ownerSubject || !row.reviewerSubject)
          reasons.push({
            kind: "unassigned",
            text: "Owner or reviewer not assigned",
          });
        if (
          !(await accessOf(row.ownerSubject)) ||
          !(await accessOf(row.reviewerSubject))
        )
          reasons.push({
            kind: "reassign",
            text: "Owner or reviewer can no longer open this project",
          });
        rows.push({ deliverableId: row._id, title: row.title, reasons });
      }
      const blocked = rows.some((row) =>
        row.reasons.some((r) =>
          ["blocker", "dependency", "impact", "reassign"].includes(r.kind),
        ),
      );
      const overdue = rows.some((row) =>
        row.reasons.some((r) => r.kind === "overdue"),
      );
      const state =
        required.length === 0
          ? ("not_configured" as const)
          : rows.every((row) => row.reasons.length === 0)
            ? ("ready" as const)
            : blocked
              ? ("blocked" as const)
              : overdue
                ? ("overdue" as const)
                : ("incomplete" as const);
      result.push({
        stageId: stage._id,
        name: stage.name,
        state,
        requiredCount: required.length,
        acceptedCount: rows.filter(
          (row) => !row.reasons.some((r) => r.kind === "not_accepted"),
        ).length,
        optionalCount: items.length - required.length,
        deliverables: rows,
      });
    }
    return {
      note: "Readiness summarises the gates configured in this project. It does not replace professional review or sign-off.",
      stages: result,
    };
  },
});

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "2026-11-10" -> "Nov 10, 2026"; anything else is returned unchanged. */
function readableDay(day: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return day;
  return `${MONTHS[Number(match[2]) - 1]} ${Number(match[3])}, ${match[1]}`;
}
