import type { Id } from "./_generated/dataModel.js";
import type { QueryCtx } from "./_generated/server.js";

type AccessContext = Pick<QueryCtx, "auth" | "db">;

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
  roles: Array<"owner" | "admin" | "engineer">,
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

// "review" means technical approval authority: only a named project reviewer
// (decision 2026-10-28), whatever their firm role. Owners and administrators
// name reviewers, and can name themselves.
export async function requireProjectAccess(
  ctx: AccessContext,
  firmId: Id<"firms">,
  projectId: Id<"projects">,
  permission: "view" | "edit" | "review",
) {
  const access = await requireFirmRole(ctx, firmId, [
    "engineer",
    "admin",
    "owner",
  ]);
  const project = await ctx.db.get(projectId);
  if (!project || project.firmId !== firmId) throw new Error("FORBIDDEN");
  const reviewer = await isProjectReviewer(
    ctx,
    projectId,
    access.identity.subject,
  );
  if (
    access.membership.role === "engineer" &&
    project.createdBy !== access.identity.subject &&
    !reviewer
  ) {
    const ledVisit = await ctx.db
      .query("siteVisits")
      .withIndex("by_project_and_lead", (q) =>
        q.eq("projectId", projectId).eq("leadSubject", access.identity.subject),
      )
      .first();
    if (!ledVisit) throw new Error("FORBIDDEN");
  }
  if (permission === "review" && !reviewer) throw new Error("FORBIDDEN");
  if (permission !== "view" && permission !== "edit" && permission !== "review")
    throw new Error("FORBIDDEN");
  return { ...access, project, reviewer };
}

// Whether a firm member could open this project, ignoring the action asked
// for. Used before naming someone as an owner or reviewer of project work.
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
  if (membership.role !== "engineer") return true;
  const project = await ctx.db.get(projectId);
  if (!project || project.firmId !== firmId) return false;
  if (project.createdBy === subject) return true;
  if (await isProjectReviewer(ctx, projectId, subject)) return true;
  const ledVisit = await ctx.db
    .query("siteVisits")
    .withIndex("by_project_and_lead", (q) =>
      q.eq("projectId", projectId).eq("leadSubject", subject),
    )
    .first();
  return Boolean(ledVisit);
}
