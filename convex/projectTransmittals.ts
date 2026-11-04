import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireProjectAccess } from "./access";
import { impactStatus, labelOf, text } from "./projectImpact";

// Issue packages and the manual transmittal log (INC-010). Assembling a
// package snapshots the exact accepted revision of each deliverable. Anything
// not accepted, blocked or carrying an unanswered change impact needs an
// authorised override with a reason. Logging a transmittal records that
// someone sent it; the system sends nothing.

type Scope = { firmId: Id<"firms">; projectId: Id<"projects"> };
const MAX_ITEMS = 100;
const MAX_LISTED = 100;
const projectScope = { firmId: v.id("firms"), projectId: v.id("projects") };

async function authority(ctx: QueryCtx, scope: Scope) {
  const access = await requireProjectAccess(
    ctx,
    scope.firmId,
    scope.projectId,
    "view",
  );
  return {
    ...access,
    canIssue: access.reviewer || access.membership.role !== "engineer",
  };
}

async function requireIssuer(ctx: QueryCtx, scope: Scope) {
  const access = await authority(ctx, scope);
  if (!access.canIssue) throw new Error("FORBIDDEN");
  return access;
}

async function packageIn(
  ctx: QueryCtx,
  scope: Scope,
  packageId: Id<"projectIssuePackages">,
) {
  const issue = await ctx.db.get(packageId);
  if (
    !issue ||
    issue.firmId !== scope.firmId ||
    issue.projectId !== scope.projectId
  )
    throw new Error("FORBIDDEN");
  return issue;
}

// The newest accepted (or since superseded) revision on record.
async function acceptedRevision(
  ctx: QueryCtx,
  deliverableId: Id<"projectDeliverables">,
) {
  const rows = await ctx.db
    .query("projectDeliverableSubmissions")
    .withIndex("by_deliverable", (q) => q.eq("deliverableId", deliverableId))
    .order("desc")
    .take(200);
  return rows.find((row) => row.status === "accepted");
}

async function flagsFor(
  ctx: QueryCtx,
  deliverable: Doc<"projectDeliverables">,
  unresolved: Map<Id<"projectDeliverables">, number>,
  accepted: Doc<"projectDeliverableSubmissions"> | undefined,
) {
  const flags: string[] = [];
  if (!accepted || deliverable.workStatus !== "accepted")
    flags.push("Output not accepted");
  const blockers = await ctx.db
    .query("projectDeliverableBlockers")
    .withIndex("by_deliverable", (q) => q.eq("deliverableId", deliverable._id))
    .take(100);
  if (blockers.some((row) => row.status === "open")) flags.push("Open blocker");
  if (unresolved.get(deliverable._id)) flags.push("Unanswered change impact");
  return flags;
}

async function build(
  ctx: MutationCtx,
  scope: Scope,
  identity: { subject: string; name?: string; email?: string },
  input: {
    title: string;
    purpose: string;
    stageId?: Id<"projectStages">;
    deliverableIds: Id<"projectDeliverables">[];
    overrideReason?: string;
    reissueOfId?: Id<"projectIssuePackages">;
    reissueReason?: string;
  },
) {
  const ids = [...new Set(input.deliverableIds)];
  if (!ids.length || ids.length > MAX_ITEMS) throw new Error("INVALID_DETAILS");
  const status = await impactStatus(ctx, scope.projectId);
  const items = [];
  let flagged = false;
  for (const id of ids) {
    const deliverable = await ctx.db.get(id);
    if (
      !deliverable ||
      deliverable.firmId !== scope.firmId ||
      deliverable.projectId !== scope.projectId
    )
      throw new Error("FORBIDDEN");
    const accepted = await acceptedRevision(ctx, id);
    const flags = await flagsFor(ctx, deliverable, status.counts, accepted);
    if (flags.length) flagged = true;
    items.push({ deliverable, accepted, flags });
  }
  const overrideReason = text(input.overrideReason, 500);
  // Draft or unapproved work only goes out with a recorded reason.
  if (flagged && !overrideReason) throw new Error("OVERRIDE_REQUIRED");
  const earlier = await ctx.db
    .query("projectIssuePackages")
    .withIndex("by_project", (q) => q.eq("projectId", scope.projectId))
    .take(1001);
  if (earlier.length > 1000) throw new Error("RECORD_LIMIT_REACHED");
  const number = earlier.reduce((max, row) => Math.max(max, row.number), 0) + 1;
  const packageId = await ctx.db.insert("projectIssuePackages", {
    firmId: scope.firmId,
    projectId: scope.projectId,
    number,
    title: text(input.title, 200, true)!,
    purpose: text(input.purpose, 300, true)!,
    stageId: input.stageId,
    reissueOfId: input.reissueOfId,
    reissueReason: input.reissueReason,
    override:
      flagged && overrideReason
        ? { reason: overrideReason, by: identity.subject }
        : undefined,
    createdBy: identity.subject,
    createdByLabel: labelOf(identity),
    createdAt: Date.now(),
  });
  for (const { deliverable, accepted, flags } of items)
    await ctx.db.insert("projectIssueItems", {
      firmId: scope.firmId,
      projectId: scope.projectId,
      packageId,
      deliverableId: deliverable._id,
      deliverableTitle: deliverable.title,
      submissionId: accepted?._id,
      revisionLabel: accepted?.revisionLabel,
      documentRef: accepted?.documentRef,
      flags,
    });
  return packageId;
}

export const assemble = mutation({
  args: {
    ...projectScope,
    title: v.string(),
    purpose: v.string(),
    stageId: v.optional(v.id("projectStages")),
    deliverableIds: v.array(v.id("projectDeliverables")),
    overrideReason: v.optional(v.string()),
  },
  returns: v.id("projectIssuePackages"),
  handler: async (ctx, args) => {
    const { identity } = await requireIssuer(ctx, args);
    if (args.stageId) {
      const stage = await ctx.db.get(args.stageId);
      if (!stage || stage.projectId !== args.projectId)
        throw new Error("FORBIDDEN");
    }
    return build(ctx, args, identity, args);
  },
});

// A reissue is a new package holding the revisions accepted now for the same
// deliverables. The original and its transmittals stay exactly as they were.
export const reissue = mutation({
  args: {
    ...projectScope,
    packageId: v.id("projectIssuePackages"),
    reason: v.string(),
    overrideReason: v.optional(v.string()),
  },
  returns: v.id("projectIssuePackages"),
  handler: async (ctx, args) => {
    const { identity } = await requireIssuer(ctx, args);
    const original = await packageIn(ctx, args, args.packageId);
    const items = await ctx.db
      .query("projectIssueItems")
      .withIndex("by_package", (q) => q.eq("packageId", original._id))
      .take(MAX_ITEMS);
    return build(ctx, args, identity, {
      title: original.title,
      purpose: original.purpose,
      stageId: original.stageId,
      deliverableIds: items.map((item) => item.deliverableId),
      overrideReason: args.overrideReason,
      reissueOfId: original._id,
      reissueReason: text(args.reason, 500, true),
    });
  },
});

export const logTransmittal = mutation({
  args: {
    ...projectScope,
    packageId: v.id("projectIssuePackages"),
    recipients: v.array(
      v.object({
        name: v.string(),
        organisation: v.optional(v.string()),
        contact: v.optional(v.string()),
      }),
    ),
    method: v.union(
      v.literal("email"),
      v.literal("portal"),
      v.literal("post"),
      v.literal("hand"),
      v.literal("other"),
    ),
    sentAt: v.number(),
    purpose: v.string(),
    reference: v.optional(v.string()),
  },
  returns: v.id("projectTransmittals"),
  handler: async (ctx, args) => {
    const { identity } = await requireIssuer(ctx, args);
    const issue = await packageIn(ctx, args, args.packageId);
    if (!args.recipients.length || args.recipients.length > 50)
      throw new Error("INVALID_DETAILS");
    if (!Number.isFinite(args.sentAt) || args.sentAt > Date.now() + 86400000)
      throw new Error("INVALID_DETAILS");
    return ctx.db.insert("projectTransmittals", {
      firmId: args.firmId,
      projectId: args.projectId,
      packageId: issue._id,
      recipients: args.recipients.map((recipient) => ({
        name: text(recipient.name, 200, true)!,
        organisation: text(recipient.organisation, 200),
        contact: text(recipient.contact, 200),
      })),
      method: args.method,
      sentAt: args.sentAt,
      purpose: text(args.purpose, 300, true)!,
      reference: text(args.reference, 300),
      loggedBy: identity.subject,
      loggedByLabel: labelOf(identity),
      loggedAt: Date.now(),
    });
  },
});

// Receipt, failure or a note is added as an event; the transmittal itself is
// never edited.
export const addTransmittalEvent = mutation({
  args: {
    ...projectScope,
    transmittalId: v.id("projectTransmittals"),
    action: v.union(
      v.literal("receipt_confirmed"),
      v.literal("delivery_failed"),
      v.literal("note"),
    ),
    detail: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity } = await requireIssuer(ctx, args);
    const transmittal = await ctx.db.get(args.transmittalId);
    if (
      !transmittal ||
      transmittal.firmId !== args.firmId ||
      transmittal.projectId !== args.projectId
    )
      throw new Error("FORBIDDEN");
    await ctx.db.insert("projectTransmittalEvents", {
      firmId: args.firmId,
      projectId: args.projectId,
      transmittalId: transmittal._id,
      action: args.action,
      detail: text(args.detail, 500, true)!,
      occurredAt: Date.now(),
      actor: identity.subject,
      actorLabel: labelOf(identity),
    });
    return null;
  },
});

export const packages = query({
  args: projectScope,
  handler: async (ctx, args) => {
    const { canIssue } = await authority(ctx, args);
    const rows = await ctx.db
      .query("projectIssuePackages")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .take(MAX_LISTED);
    const replaced = new Set(
      rows.flatMap((row) => (row.reissueOfId ? [row.reissueOfId] : [])),
    );
    const list = [];
    for (const issue of rows) {
      const items = await ctx.db
        .query("projectIssueItems")
        .withIndex("by_package", (q) => q.eq("packageId", issue._id))
        .take(MAX_ITEMS);
      const transmittals = [];
      for (const row of await ctx.db
        .query("projectTransmittals")
        .withIndex("by_package", (q) => q.eq("packageId", issue._id))
        .order("desc")
        .take(50)) {
        const events = await ctx.db
          .query("projectTransmittalEvents")
          .withIndex("by_transmittal", (q) => q.eq("transmittalId", row._id))
          .take(50);
        transmittals.push({ ...row, events });
      }
      list.push({
        ...issue,
        items,
        transmittals,
        replacedByLaterIssue: replaced.has(issue._id),
      });
    }
    const deliverables = await ctx.db
      .query("projectDeliverables")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(200);
    const status = await impactStatus(ctx, args.projectId);
    const choices = [];
    for (const deliverable of deliverables.filter((row) => row.active)) {
      const accepted = await acceptedRevision(ctx, deliverable._id);
      choices.push({
        _id: deliverable._id,
        title: deliverable.title,
        revisionLabel: accepted?.revisionLabel,
        flags: await flagsFor(ctx, deliverable, status.counts, accepted),
      });
    }
    return {
      canIssue,
      notice:
        "This log records issues made outside the system. Aetos Flow does not send anything to recipients.",
      packages: list,
      choices,
    };
  },
});
