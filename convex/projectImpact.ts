import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import {
  memberLabel,
  requireProjectAccess,
  subjectHasProjectAccess,
} from "./access";

// Potential deliverable impact (INC-006). An approved change is linked to the
// deliverables it may affect, by matching context or by a person's choice. A
// link is a prompt to look, not a finding that the output is affected; an
// accountable person records what they did, with a reason.

type Scope = { firmId: Id<"firms">; projectId: Id<"projects"> };
type Identity = { subject: string; name?: string; email?: string };
type Disposition = Doc<"projectImpactLinks">["disposition"];

const MAX_LISTED = 200;
const MAX_CONTEXT = 50;
const UNRESOLVED: Disposition[] = ["open", "needs_clarification"];

const projectScope = { firmId: v.id("firms"), projectId: v.id("projects") };

export function labelOf(identity: Identity, fallback = "Project member") {
  return identity.name || identity.email || fallback;
}

export function text(
  value: string | undefined,
  limit: number,
  required = false,
) {
  const result = value?.trim();
  if ((required && !result) || (result && result.length > limit))
    throw new Error("INVALID_DETAILS");
  return result || undefined;
}

function list(values: string[] | undefined) {
  const clean = [
    ...new Set((values ?? []).map((item) => text(item, 100, true)!)),
  ];
  if (clean.length > MAX_CONTEXT) throw new Error("INVALID_DETAILS");
  return clean;
}

export function dateChecked(value: string | undefined) {
  const date = value?.trim();
  if (!date) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))
    throw new Error("INVALID_DETAILS");
  return date;
}

const same = (a: string | undefined, b: string | undefined) =>
  Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());

export async function deliverableIn(
  ctx: QueryCtx,
  scope: Scope,
  deliverableId: Id<"projectDeliverables">,
) {
  const deliverable = await ctx.db.get(deliverableId);
  if (
    !deliverable ||
    deliverable.firmId !== scope.firmId ||
    deliverable.projectId !== scope.projectId
  )
    throw new Error("FORBIDDEN");
  return deliverable;
}

async function proposalIn(
  ctx: QueryCtx,
  scope: Scope,
  proposalId: Id<"projectChangeProposals">,
) {
  const proposal = await ctx.db.get(proposalId);
  if (
    !proposal ||
    proposal.firmId !== scope.firmId ||
    proposal.projectId !== scope.projectId
  )
    throw new Error("FORBIDDEN");
  return proposal;
}

async function linkIn(
  ctx: QueryCtx,
  scope: Scope,
  linkId: Id<"projectImpactLinks">,
) {
  const link = await ctx.db.get(linkId);
  if (
    !link ||
    link.firmId !== scope.firmId ||
    link.projectId !== scope.projectId
  )
    throw new Error("FORBIDDEN");
  return link;
}

export async function ownerChecked(
  ctx: QueryCtx,
  scope: Scope,
  subject: string | undefined,
) {
  if (!subject) return { subject: undefined, label: undefined };
  if (
    !(await subjectHasProjectAccess(
      ctx,
      scope.firmId,
      scope.projectId,
      subject,
    ))
  )
    throw new Error("OWNER_NOT_ON_PROJECT");
  const member = await ctx.db
    .query("memberships")
    .withIndex("by_firm_and_subject", (q) =>
      q.eq("firmId", scope.firmId).eq("subject", subject),
    )
    .unique();
  return { subject, label: memberLabel(member, "Project member") };
}

async function recordEvent(
  ctx: MutationCtx,
  link: Doc<"projectImpactLinks">,
  action: Doc<"projectImpactEvents">["action"],
  identity: Identity,
  reason: string,
) {
  await ctx.db.insert("projectImpactEvents", {
    firmId: link.firmId,
    projectId: link.projectId,
    linkId: link._id,
    action,
    reason,
    actor: identity.subject,
    actorLabel: labelOf(identity),
    occurredAt: Date.now(),
  });
}

export const createDeliverable = mutation({
  args: {
    ...projectScope,
    title: v.string(),
    discipline: v.optional(v.string()),
    ownerSubject: v.optional(v.string()),
    reviewerSubject: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    stageId: v.optional(v.id("projectStages")),
    rooms: v.optional(v.array(v.string())),
    systems: v.optional(v.array(v.string())),
    equipmentIds: v.optional(v.array(v.id("projectEquipment"))),
  },
  returns: v.id("projectDeliverables"),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const owner = await ownerChecked(ctx, args, args.ownerSubject);
    const reviewer = await ownerChecked(ctx, args, args.reviewerSubject);
    const dueDate = dateChecked(args.dueDate);
    if (args.stageId) {
      const stage = await ctx.db.get(args.stageId);
      if (!stage || stage.projectId !== args.projectId)
        throw new Error("FORBIDDEN");
    }
    const equipmentIds = [...new Set(args.equipmentIds ?? [])];
    if (equipmentIds.length > MAX_CONTEXT) throw new Error("INVALID_DETAILS");
    for (const id of equipmentIds) {
      const equipment = await ctx.db.get(id);
      if (!equipment || equipment.projectId !== args.projectId)
        throw new Error("FORBIDDEN");
    }
    const now = Date.now();
    const id = await ctx.db.insert("projectDeliverables", {
      firmId: args.firmId,
      projectId: args.projectId,
      title: text(args.title, 200, true)!,
      discipline: text(args.discipline, 100),
      ownerSubject: owner.subject,
      ownerLabel: owner.label,
      reviewerSubject: reviewer.subject,
      reviewerLabel: reviewer.label,
      dueDate,
      stageId: args.stageId,
      workStatus: "not_started",
      rooms: list(args.rooms),
      systems: list(args.systems),
      equipmentIds,
      active: true,
      createdBy: identity.subject,
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("projectDeliverableEvents", {
      firmId: args.firmId,
      projectId: args.projectId,
      deliverableId: id,
      action: "created",
      actor: identity.subject,
      actorLabel: labelOf(identity),
      occurredAt: now,
    });
    return id;
  },
});

export const updateDeliverable = mutation({
  args: {
    ...projectScope,
    deliverableId: v.id("projectDeliverables"),
    title: v.optional(v.string()),
    discipline: v.optional(v.string()),
    rooms: v.optional(v.array(v.string())),
    systems: v.optional(v.array(v.string())),
    equipmentIds: v.optional(v.array(v.id("projectEquipment"))),
    active: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "edit");
    const deliverable = await deliverableIn(ctx, args, args.deliverableId);
    const patch: Partial<Doc<"projectDeliverables">> = {
      updatedAt: Date.now(),
    };
    if (args.title !== undefined) patch.title = text(args.title, 200, true)!;
    if (args.discipline !== undefined)
      patch.discipline = text(args.discipline, 100);
    if (args.rooms) patch.rooms = list(args.rooms);
    if (args.systems) patch.systems = list(args.systems);
    if (args.equipmentIds) {
      const ids = [...new Set(args.equipmentIds)];
      if (ids.length > MAX_CONTEXT) throw new Error("INVALID_DETAILS");
      for (const id of ids) {
        const equipment = await ctx.db.get(id);
        if (!equipment || equipment.projectId !== args.projectId)
          throw new Error("FORBIDDEN");
      }
      patch.equipmentIds = ids;
    }
    if (args.active !== undefined) patch.active = args.active;
    await ctx.db.patch(deliverable._id, patch);
    return null;
  },
});

async function unresolvedCounts(ctx: QueryCtx, projectId: Id<"projects">) {
  const counts = new Map<Id<"projectDeliverables">, number>();
  let total = 0;
  for (const disposition of UNRESOLVED) {
    const rows = await ctx.db
      .query("projectImpactLinks")
      .withIndex("by_project_and_disposition", (q) =>
        q.eq("projectId", projectId).eq("disposition", disposition),
      )
      .take(1001);
    if (rows.length > 1000) throw new Error("RECORD_LIMIT_REACHED");
    for (const link of rows) {
      const proposal = await ctx.db.get(link.proposalId);
      // Only decided changes carry required dispositions.
      if (proposal?.status !== "approved") continue;
      total += 1;
      counts.set(link.deliverableId, (counts.get(link.deliverableId) ?? 0) + 1);
    }
  }
  return { counts, total };
}

// All-clear is only claimed when no approved change has an unresolved impact
// on a deliverable. Other modules (readiness) call this.
export async function impactStatus(ctx: QueryCtx, projectId: Id<"projects">) {
  const { counts, total } = await unresolvedCounts(ctx, projectId);
  return { unresolved: total, allClear: total === 0, counts };
}

export const deliverables = query({
  args: projectScope,
  handler: async (ctx, args) => {
    const { membership, reviewer } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "view",
    );
    const rows = await ctx.db
      .query("projectDeliverables")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(MAX_LISTED);
    const status = await impactStatus(ctx, args.projectId);
    const equipment = await ctx.db
      .query("projectEquipment")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(MAX_LISTED);
    return {
      canWaive: reviewer || membership.role !== "engineer",
      unresolved: status.unresolved,
      deliverables: rows.map((row) => ({
        ...row,
        unresolvedImpacts: status.counts.get(row._id) ?? 0,
      })),
      equipment: equipment.map((item) => ({
        _id: item._id,
        label:
          item.equipmentTag ||
          item.equipmentType ||
          item.description ||
          "Equipment",
        room: item.room,
        system: item.system,
      })),
    };
  },
});

// Suggests deliverables a change may touch, from shared equipment, room,
// system or discipline context. Creates open links; running it again adds only
// what is missing.
export const suggestImpacts = mutation({
  args: { ...projectScope, proposalId: v.id("projectChangeProposals") },
  returns: v.object({ created: v.number(), existing: v.number() }),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const proposal = await proposalIn(ctx, args, args.proposalId);
    if (proposal.status === "rejected" || proposal.status === "withdrawn")
      throw new Error("NOT_PENDING");
    const equipment = await ctx.db.get(proposal.equipmentId);
    if (!equipment) throw new Error("FORBIDDEN");
    const deliverables = await ctx.db
      .query("projectDeliverables")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(MAX_LISTED);
    let created = 0;
    let existing = 0;
    for (const deliverable of deliverables) {
      if (!deliverable.active) continue;
      const reasons: string[] = [];
      if (deliverable.equipmentIds.includes(equipment._id))
        reasons.push("lists this equipment");
      if (deliverable.rooms.some((room) => same(room, equipment.room)))
        reasons.push(`covers room ${equipment.room}`);
      if (deliverable.systems.some((system) => same(system, equipment.system)))
        reasons.push(`covers system ${equipment.system}`);
      if (!reasons.length) continue;
      const found = await ctx.db
        .query("projectImpactLinks")
        .withIndex("by_proposal_and_deliverable", (q) =>
          q.eq("proposalId", proposal._id).eq("deliverableId", deliverable._id),
        )
        .first();
      if (found) {
        existing += 1;
        continue;
      }
      const link = await ctx.db.insert("projectImpactLinks", {
        firmId: args.firmId,
        projectId: args.projectId,
        proposalId: proposal._id,
        equipmentId: equipment._id,
        deliverableId: deliverable._id,
        relation: "suggested",
        basis: `Suggested because the deliverable ${reasons.join(" and ")}.`,
        disposition: "open",
        createdBy: identity.subject,
        createdAt: Date.now(),
      });
      await recordEvent(
        ctx,
        (await ctx.db.get(link))!,
        "linked",
        identity,
        "Suggested from shared context",
      );
      created += 1;
    }
    return { created, existing };
  },
});

export const linkDeliverable = mutation({
  args: {
    ...projectScope,
    proposalId: v.id("projectChangeProposals"),
    deliverableId: v.id("projectDeliverables"),
    basis: v.string(),
  },
  returns: v.id("projectImpactLinks"),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const proposal = await proposalIn(ctx, args, args.proposalId);
    if (proposal.status === "rejected" || proposal.status === "withdrawn")
      throw new Error("NOT_PENDING");
    const deliverable = await deliverableIn(ctx, args, args.deliverableId);
    const basis = text(args.basis, 500, true)!;
    const found = await ctx.db
      .query("projectImpactLinks")
      .withIndex("by_proposal_and_deliverable", (q) =>
        q.eq("proposalId", proposal._id).eq("deliverableId", deliverable._id),
      )
      .first();
    if (found) return found._id;
    const id = await ctx.db.insert("projectImpactLinks", {
      firmId: args.firmId,
      projectId: args.projectId,
      proposalId: proposal._id,
      equipmentId: proposal.equipmentId,
      deliverableId: deliverable._id,
      relation: "manual",
      basis,
      disposition: "open",
      createdBy: identity.subject,
      createdAt: Date.now(),
    });
    await recordEvent(ctx, (await ctx.db.get(id))!, "linked", identity, basis);
    return id;
  },
});

export const recordDisposition = mutation({
  args: {
    ...projectScope,
    linkId: v.id("projectImpactLinks"),
    disposition: v.union(
      v.literal("updated"),
      v.literal("not_affected"),
      v.literal("needs_clarification"),
      v.literal("waived"),
    ),
    reason: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity, membership, reviewer } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "view",
    );
    const link = await linkIn(ctx, args, args.linkId);
    const proposal = await ctx.db.get(link.proposalId);
    if (proposal?.status !== "approved") throw new Error("CHANGE_NOT_APPROVED");
    const deliverable = await deliverableIn(ctx, args, link.deliverableId);
    const reason = text(args.reason, 500, true)!;
    const isOwner = deliverable.ownerSubject === identity.subject;
    const isAuthority = reviewer || membership.role !== "engineer";
    // The assigned owner answers for their output; a waiver, which closes the
    // item without anyone checking the output, needs an authority.
    if (args.disposition === "waived" ? !isAuthority : !isOwner && !isAuthority)
      throw new Error("FORBIDDEN");
    await ctx.db.patch(link._id, {
      disposition: args.disposition,
      reason,
      dispositionBy: identity.subject,
      dispositionByLabel: labelOf(identity),
      dispositionAt: Date.now(),
    });
    await recordEvent(ctx, link, args.disposition, identity, reason);
    return null;
  },
});

export const reopen = mutation({
  args: {
    ...projectScope,
    linkId: v.id("projectImpactLinks"),
    reason: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const link = await linkIn(ctx, args, args.linkId);
    const reason = text(args.reason, 500, true)!;
    if (link.disposition === "open") return null;
    await ctx.db.patch(link._id, {
      disposition: "open",
      reason: undefined,
      dispositionBy: undefined,
      dispositionByLabel: undefined,
      dispositionAt: undefined,
    });
    await recordEvent(ctx, link, "reopened", identity, reason);
    return null;
  },
});

async function linkViews(ctx: QueryCtx, links: Doc<"projectImpactLinks">[]) {
  const views = [];
  for (const link of links) {
    const deliverable = await ctx.db.get(link.deliverableId);
    const events = await ctx.db
      .query("projectImpactEvents")
      .withIndex("by_link", (q) => q.eq("linkId", link._id))
      .take(50);
    views.push({
      ...link,
      deliverable: deliverable
        ? {
            _id: deliverable._id,
            title: deliverable.title,
            discipline: deliverable.discipline,
            ownerSubject: deliverable.ownerSubject,
            ownerLabel: deliverable.ownerLabel,
          }
        : null,
      events,
    });
  }
  return views;
}

export const forChange = query({
  args: { ...projectScope, proposalId: v.id("projectChangeProposals") },
  handler: async (ctx, args) => {
    const { identity, membership, reviewer } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "view",
    );
    const proposal = await proposalIn(ctx, args, args.proposalId);
    const links = await ctx.db
      .query("projectImpactLinks")
      .withIndex("by_proposal", (q) => q.eq("proposalId", proposal._id))
      .take(MAX_LISTED);
    return {
      viewer: identity.subject,
      canWaive: reviewer || membership.role !== "engineer",
      approved: proposal.status === "approved",
      notice:
        "Potentially affected deliverables only. This list is not an exhaustive check of every drawing or calculation.",
      links: await linkViews(ctx, links),
    };
  },
});

async function valueOf(ctx: QueryCtx, proposal: Doc<"projectChangeProposals">) {
  if (proposal.kind === "register")
    return { value: proposal.expectedValue || undefined, unit: undefined };
  if (!proposal.expectedApprovalId)
    return { value: undefined, unit: undefined };
  const approval = await ctx.db.get(proposal.expectedApprovalId);
  const revision = approval ? await ctx.db.get(approval.revisionId) : null;
  return { value: revision?.value, unit: revision?.unit };
}

// Recent project changes, newest first, with the value before and after, the
// cited source, the decision and the deliverables flagged. Filters narrow it.
export const timeline = query({
  args: {
    ...projectScope,
    equipmentId: v.optional(v.id("projectEquipment")),
    room: v.optional(v.string()),
    system: v.optional(v.string()),
    discipline: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("returned"),
        v.literal("approved"),
        v.literal("rejected"),
        v.literal("withdrawn"),
      ),
    ),
    from: v.optional(v.number()),
    to: v.optional(v.number()),
    deliverableId: v.optional(v.id("projectDeliverables")),
  },
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "view");
    if (args.equipmentId) {
      const equipment = await ctx.db.get(args.equipmentId);
      if (!equipment || equipment.projectId !== args.projectId)
        throw new Error("FORBIDDEN");
    }
    if (args.deliverableId) await deliverableIn(ctx, args, args.deliverableId);
    const proposals = args.status
      ? await ctx.db
          .query("projectChangeProposals")
          .withIndex("by_project_and_status", (q) =>
            q.eq("projectId", args.projectId).eq("status", args.status!),
          )
          .order("desc")
          .take(500)
      : (
          await Promise.all(
            (
              [
                "pending",
                "returned",
                "approved",
                "rejected",
                "withdrawn",
              ] as const
            ).map((status) =>
              ctx.db
                .query("projectChangeProposals")
                .withIndex("by_project_and_status", (q) =>
                  q.eq("projectId", args.projectId).eq("status", status),
                )
                .order("desc")
                .take(200),
            ),
          )
        ).flat();
    const entries = [];
    for (const proposal of proposals) {
      if (args.equipmentId && proposal.equipmentId !== args.equipmentId)
        continue;
      const when = proposal.decidedAt ?? proposal.proposedAt;
      if (args.from !== undefined && when < args.from) continue;
      if (args.to !== undefined && when > args.to) continue;
      const equipment = await ctx.db.get(proposal.equipmentId);
      if (!equipment) continue;
      if (args.room && !same(equipment.room, args.room)) continue;
      if (args.system && !same(equipment.system, args.system)) continue;
      if (args.discipline && !same(equipment.discipline, args.discipline))
        continue;
      const links = await ctx.db
        .query("projectImpactLinks")
        .withIndex("by_proposal", (q) => q.eq("proposalId", proposal._id))
        .take(MAX_LISTED);
      if (
        args.deliverableId &&
        !links.some((link) => link.deliverableId === args.deliverableId)
      )
        continue;
      const source = proposal.sourceId
        ? await ctx.db.get(proposal.sourceId)
        : null;
      const importRow = proposal.importRowId
        ? await ctx.db.get(proposal.importRowId)
        : null;
      const deliverables = [];
      for (const link of links) {
        const deliverable = await ctx.db.get(link.deliverableId);
        if (deliverable)
          deliverables.push({
            linkId: link._id,
            deliverableId: deliverable._id,
            title: deliverable.title,
            disposition: link.disposition,
          });
      }
      entries.push({
        proposalId: proposal._id,
        when,
        status: proposal.status,
        kind: proposal.kind,
        field: proposal.field,
        equipment: {
          _id: equipment._id,
          label:
            equipment.equipmentTag ||
            equipment.equipmentType ||
            equipment.description ||
            "Equipment",
          room: equipment.room,
          system: equipment.system,
          discipline: equipment.discipline,
        },
        previous: await valueOf(ctx, proposal),
        proposed: { value: proposal.value, unit: proposal.unit },
        reason: proposal.reason,
        source: source
          ? { title: source.title, revision: source.revision }
          : undefined,
        importRow: importRow ? { rowNumber: importRow.rowNumber } : undefined,
        proposedByLabel: proposal.proposedByLabel,
        decidedByLabel: proposal.decidedByLabel,
        decisionReason: proposal.decisionReason,
        unresolvedImpacts: deliverables.filter((item) =>
          UNRESOLVED.includes(item.disposition),
        ).length,
        deliverables,
      });
    }
    entries.sort((a, b) => b.when - a.when);
    return entries.slice(0, 200);
  },
});

export const summary = query({
  args: projectScope,
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "view");
    const status = await impactStatus(ctx, args.projectId);
    return {
      unresolved: status.unresolved,
      allClear: status.allClear,
      note: "All clear only means every linked impact has a recorded disposition. It does not mean every affected output has been found.",
    };
  },
});
