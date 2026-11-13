import type { Doc, Id } from "./_generated/dataModel.js";
import type { QueryCtx } from "./_generated/server.js";

type AccessContext = Pick<QueryCtx, "auth" | "db">;

/**
 * Firm roles (decision 2026-11-11, from the RBAC and segment sheet):
 * - owner / admin = Enterprise: sees every project read-only, manages the
 *   team and segments, edits only projects they are on. The owner founded
 *   the firm and is the only one who can name or remove other Enterprise
 *   members.
 * - segment_lead: edits every project in their segments, reads the rest of
 *   the firm, puts people on projects in their segments.
 * - lead_engineer: edits every project in their segments (and any project
 *   they are on), assigns work items on projects they edit.
 * - engineer (Engineer / Designer): edits projects they are on, reads the rest
 *   of their segments.
 */
export type FirmRole = Doc<"memberships">["role"];
export const ALL_ROLES: FirmRole[] = [
  "owner",
  "admin",
  "segment_lead",
  "lead_engineer",
  "engineer",
];

// Lead Engineers edit every project in their segments, as in the RBAC sheet
// (product owner's choice, 2026-11-11). False limits them to projects they
// are on.
export const LEAD_ENGINEER_EDITS_WHOLE_SEGMENT = true;

export function isEnterprise(role: FirmRole) {
  return role === "owner" || role === "admin";
}

/** How a firm member is shown to others: name, else email, else fallback. */
export function memberLabel(
  member: { name?: string; email?: string } | null | undefined,
  fallback = "Firm member",
) {
  return member?.name || member?.email || fallback;
}

export async function requireIdentity(ctx: AccessContext) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity?.subject) {
    throw new Error("UNAUTHENTICATED");
  }

  return identity;
}

export async function requireFirmMembership(
  ctx: AccessContext,
  firmId: Id<"firms">,
) {
  const identity = await requireIdentity(ctx);
  const membership = await ctx.db
    .query("memberships")
    .withIndex("by_firm_and_subject", (query) =>
      query.eq("firmId", firmId).eq("subject", identity.subject),
    )
    .unique();

  if (!membership || membership.status !== "active") {
    throw new Error("FORBIDDEN");
  }

  return { identity, membership };
}

export async function requireFirmRole(
  ctx: AccessContext,
  firmId: Id<"firms">,
  roles: FirmRole[],
) {
  const access = await requireFirmMembership(ctx, firmId);
  if (!roles.includes(access.membership.role)) {
    throw new Error("FORBIDDEN");
  }

  return access;
}

export async function isProjectReviewer(
  ctx: AccessContext,
  projectId: Id<"projects">,
  subject: string,
) {
  const row = await ctx.db
    .query("projectReviewers")
    .withIndex("by_project_and_subject", (q) =>
      q.eq("projectId", projectId).eq("subject", subject),
    )
    .first();
  return Boolean(row?.active);
}

/**
 * Whether someone is "on" a project: put on it by a Segment Lead or
 * Enterprise, its creator, a named reviewer, or the lead of one of its visits.
 */
export async function isOnProject(
  ctx: AccessContext,
  project: Doc<"projects">,
  subject: string,
) {
  if (project.createdBy === subject) return true;
  const member = await ctx.db
    .query("projectMembers")
    .withIndex("by_project_and_subject", (q) =>
      q.eq("projectId", project._id).eq("subject", subject),
    )
    .first();
  if (member?.active) return true;
  if (await isProjectReviewer(ctx, project._id, subject)) return true;
  const ledVisit = await ctx.db
    .query("siteVisits")
    .withIndex("by_project_and_lead", (q) =>
      q.eq("projectId", project._id).eq("leadSubject", subject),
    )
    .first();
  return Boolean(ledVisit);
}

/**
 * Who may approve a proposed change (product owner, 2026-11-13): a Lead
 * Engineer, Segment Lead or Enterprise reviewer may approve any change,
 * their own included. An Engineer / Designer's change needs one of those;
 * an Engineer / Designer reviewer cannot approve their own change or another
 * Engineer / Designer's. A proposer who has left the firm counts as an
 * Engineer / Designer, the strict case.
 */
export function canApproveChange(
  approverRole: FirmRole,
  proposerRole: FirmRole | undefined,
) {
  return (
    approverRole !== "engineer" || (proposerRole ?? "engineer") !== "engineer"
  );
}

/** The firm role of whoever proposed a change, if they are still a member. */
export async function proposerRole(
  ctx: AccessContext,
  firmId: Id<"firms">,
  subject: string,
) {
  const member = await ctx.db
    .query("memberships")
    .withIndex("by_firm_and_subject", (q) =>
      q.eq("firmId", firmId).eq("subject", subject),
    )
    .unique();
  return member && member.status === "active" ? member.role : undefined;
}

export type ProjectLevel = "none" | "view" | "edit";

/** Pure rule: what a role may do on a project, given its ties to it. */
export function levelFor(
  role: FirmRole,
  onProject: boolean,
  inSegment: boolean,
  hasSegment: boolean,
): ProjectLevel {
  if (isEnterprise(role)) return onProject ? "edit" : "view";
  if (role === "segment_lead")
    return inSegment || !hasSegment || onProject ? "edit" : "view";
  if (onProject) return "edit";
  if (role === "lead_engineer" && inSegment)
    return LEAD_ENGINEER_EDITS_WHOLE_SEGMENT ? "edit" : "view";
  return inSegment ? "view" : "none";
}

export async function projectAccessFor(
  ctx: AccessContext,
  membership: Doc<"memberships">,
  project: Doc<"projects">,
) {
  const subject = membership.subject;
  const reviewer = await isProjectReviewer(ctx, project._id, subject);
  const onProject = reviewer || (await isOnProject(ctx, project, subject));
  const inSegment = Boolean(
    project.segmentId && membership.segmentIds?.includes(project.segmentId),
  );
  const level = levelFor(
    membership.role,
    onProject,
    inSegment,
    Boolean(project.segmentId),
  );
  return {
    level,
    reviewer,
    onProject,
    inSegment,
    // Leads a project: milestones, details, work assignment, issuing.
    manager: level === "edit" && membership.role !== "engineer",
    // Puts people on the project and names its reviewers.
    canAssignPeople:
      isEnterprise(membership.role) ||
      (membership.role === "segment_lead" && level === "edit"),
  };
}

// "review" means technical approval authority: only a named project reviewer
// (decision 2026-10-28), whatever their firm role. A read-only member can run
// no mutation on the project, whatever permission the caller asked for.
export async function requireProjectAccess(
  ctx: AccessContext,
  firmId: Id<"firms">,
  projectId: Id<"projects">,
  permission: "view" | "edit" | "review",
) {
  const access = await requireFirmMembership(ctx, firmId);
  const project = await ctx.db.get(projectId);
  if (!project || project.firmId !== firmId) throw new Error("FORBIDDEN");
  const rights = await projectAccessFor(ctx, access.membership, project);
  if (rights.level === "none") throw new Error("FORBIDDEN");
  const writing = typeof (ctx.db as { insert?: unknown }).insert === "function";
  if ((permission !== "view" || writing) && rights.level !== "edit")
    throw new Error("FORBIDDEN_READ_ONLY");
  if (permission === "review" && !rights.reviewer) throw new Error("FORBIDDEN");
  if (permission !== "view" && permission !== "edit" && permission !== "review")
    throw new Error("FORBIDDEN");
  return { ...access, project, ...rights };
}

// Whether a firm member could edit this project. Used before naming someone
// as an owner or reviewer of project work.
export async function subjectHasProjectAccess(
  ctx: AccessContext,
  firmId: Id<"firms">,
  projectId: Id<"projects">,
  subject: string,
) {
  const membership = await ctx.db
    .query("memberships")
    .withIndex("by_firm_and_subject", (q) =>
      q.eq("firmId", firmId).eq("subject", subject),
    )
    .unique();
  if (!membership || membership.status !== "active") return false;
  const project = await ctx.db.get(projectId);
  if (!project || project.firmId !== firmId) return false;
  const rights = await projectAccessFor(ctx, membership, project);
  // Work goes only to people who can change the project.
  return rights.level === "edit";
}

/**
 * Visit screens: the visit lead, or anyone who can open its project. Changes
 * (any mutation) need edit rights on the project unless you lead the visit.
 */
export async function canOpenVisit(
  ctx: AccessContext,
  membership: Doc<"memberships">,
  visit: Doc<"siteVisits">,
) {
  if (visit.leadSubject === membership.subject) return true;
  const project = await ctx.db.get(visit.projectId);
  if (!project || project.firmId !== membership.firmId) return false;
  const { level } = await projectAccessFor(ctx, membership, project);
  const writing = typeof (ctx.db as { insert?: unknown }).insert === "function";
  return writing ? level === "edit" : level !== "none";
}

/**
 * Who can start a project (decision 2026-11-11): Enterprise in any segment;
 * Segment Leads and Lead Engineers in one of their segments. Engineers and
 * Designers cannot. The creator is on the project from the start.
 */
export async function requireProjectCreator(
  ctx: AccessContext,
  firmId: Id<"firms">,
  segmentId: Id<"segments"> | undefined,
) {
  const access = await requireFirmMembership(ctx, firmId);
  const { role, segmentIds = [] } = access.membership;
  if (role === "engineer") throw new Error("FORBIDDEN");
  if (segmentId) {
    const segment = await ctx.db.get(segmentId);
    if (!segment || segment.firmId !== firmId || segment.archived)
      throw new Error("SEGMENT_NOT_FOUND");
    if (!isEnterprise(role) && !segmentIds.includes(segmentId))
      throw new Error("FORBIDDEN");
  } else if (!isEnterprise(role) && segmentIds.length > 0) {
    throw new Error("SEGMENT_REQUIRED");
  }
  return access;
}
