import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { query, type QueryCtx } from "./_generated/server";
import { projectAccessFor, requireFirmMembership } from "./access";

/**
 * Firm-level reads for the signed-in Home and the Projects list. Read-only:
 * every item links to the project screen that owns the work.
 */

const MAX_PROJECTS = 200;
const MAX_PER_PROJECT = 300;
const MAX_REVIEWS = 25;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function label(equipment: Doc<"projectEquipment"> | null) {
  return equipment
    ? equipment.equipmentTag || equipment.equipmentType || "Equipment"
    : "Equipment";
}

async function visibleProjects(
  ctx: QueryCtx,
  firmId: Id<"firms">,
  membership: Doc<"memberships">,
) {
  const all = await ctx.db
    .query("projects")
    .withIndex("by_firm", (q) => q.eq("firmId", firmId))
    .take(MAX_PROJECTS);
  const projects = [];
  const reviewerOf = new Set<Id<"projects">>();
  const access = new Map<Id<"projects">, "view" | "edit">();
  for (const project of all) {
    const rights = await projectAccessFor(ctx, membership, project);
    if (rights.level === "none") continue;
    projects.push(project);
    access.set(project._id, rights.level);
    if (rights.reviewer) reviewerOf.add(project._id);
  }
  return { projects, reviewerOf, access };
}

export const overview = query({
  args: { firmId: v.id("firms"), today: v.string() },
  handler: async (ctx, args) => {
    const { identity, membership } = await requireFirmMembership(
      ctx,
      args.firmId,
    );
    if (!DATE.test(args.today)) throw new Error("INVALID_DATE");
    const { projects, reviewerOf, access } = await visibleProjects(
      ctx,
      args.firmId,
      membership,
    );
    const firmSegments = (
      await ctx.db
        .query("segments")
        .withIndex("by_firm", (q) => q.eq("firmId", args.firmId))
        .take(100)
    ).filter((segment) => !segment.archived);
    const segmentNames = new Map(
      firmSegments.map((segment) => [segment._id, segment.name]),
    );

    const rows = [];
    const reviews = [];
    const returned = [];
    for (const project of projects) {
      const [equipment, pending, deliverables, myReturned, milestones] =
        await Promise.all([
          ctx.db
            .query("projectEquipment")
            .withIndex("by_project", (q) => q.eq("projectId", project._id))
            .take(MAX_PER_PROJECT * 4),
          ctx.db
            .query("projectChangeProposals")
            .withIndex("by_project_and_status", (q) =>
              q.eq("projectId", project._id).eq("status", "pending"),
            )
            .take(MAX_PER_PROJECT),
          ctx.db
            .query("projectDeliverables")
            .withIndex("by_project", (q) => q.eq("projectId", project._id))
            .take(MAX_PER_PROJECT),
          ctx.db
            .query("projectChangeProposals")
            .withIndex("by_project_and_status", (q) =>
              q.eq("projectId", project._id).eq("status", "returned"),
            )
            .take(MAX_PER_PROJECT),
          ctx.db
            .query("projectMilestones")
            .withIndex("by_project", (q) => q.eq("projectId", project._id))
            .take(MAX_PER_PROJECT),
        ]);
      const open = deliverables.filter(
        (d) => d.active && d.workStatus !== "accepted",
      );
      const overdue = open.filter((d) => d.dueDate && d.dueDate < args.today);
      const planned = milestones
        .filter((m) => m.status === "planned")
        .sort((a, b) => a.date.localeCompare(b.date));
      const missed = planned.filter((m) => m.date < args.today);
      const next = missed[0] ?? planned[0] ?? null;
      const started =
        Boolean(project.baselinedAt) ||
        equipment.length > 0 ||
        milestones.some((m) => m.status === "done");
      // Worked out from the record, never stored: a missed milestone or an
      // overdue deliverable puts a project at risk.
      const health =
        (project.status ?? "active") !== "active"
          ? ("paused" as const)
          : missed.length || overdue.length
            ? ("at_risk" as const)
            : started
              ? ("on_track" as const)
              : ("planning" as const);
      rows.push({
        _id: project._id,
        name: project.name,
        siteName: project.siteName,
        number: project.number,
        status: project.status ?? "active",
        equipment: equipment.length,
        pendingChanges: pending.length,
        overdueDeliverables: overdue.length,
        openDeliverables: open.length,
        isReviewer: reviewerOf.has(project._id),
        segmentId: project.segmentId ?? null,
        segment: project.segmentId
          ? (segmentNames.get(project.segmentId) ?? null)
          : null,
        canEdit: access.get(project._id) === "edit",
        baselineLabel: project.baselinedAt
          ? (project.baselineLabel ?? "Baseline")
          : null,
        createdAt: project.createdAt,
        health,
        missedMilestones: missed.length,
        nextMilestone: next ? { title: next.title, date: next.date } : null,
      });
      if (reviewerOf.has(project._id))
        for (const proposal of pending) {
          if (reviews.length >= MAX_REVIEWS) break;
          reviews.push({
            proposalId: proposal._id,
            projectId: project._id,
            projectName: project.name,
            equipment: label(await ctx.db.get(proposal.equipmentId)),
            field: proposal.field,
            value: proposal.value,
            unit: proposal.unit,
            proposedBy: proposal.proposedByLabel,
            proposedAt: proposal.proposedAt,
            own: proposal.proposedBy === identity.subject,
          });
        }
      for (const proposal of myReturned) {
        if (proposal.proposedBy !== identity.subject) continue;
        if (returned.length >= MAX_REVIEWS) break;
        returned.push({
          proposalId: proposal._id,
          projectId: project._id,
          projectName: project.name,
          equipment: label(await ctx.db.get(proposal.equipmentId)),
          field: proposal.field,
          reason: proposal.decisionReason,
          decidedBy: proposal.decidedByLabel,
        });
      }
    }
    rows.sort((a, b) => b.createdAt - a.createdAt);
    reviews.sort((a, b) => a.proposedAt - b.proposedAt);
    return {
      role: membership.role,
      mySegmentIds: membership.segmentIds ?? [],
      segments: firmSegments
        .map((segment) => ({ _id: segment._id, name: segment.name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      projects: rows,
      reviews,
      returned,
      truncated: projects.length >= MAX_PROJECTS,
    };
  },
});
