import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { memberLabel, subjectHasProjectAccess } from "./access";

// Small helpers shared by the project modules.

type Scope = { firmId: Id<"firms">; projectId: Id<"projects"> };
type Identity = { subject: string; name?: string; email?: string };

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

export function dateChecked(value: string | undefined) {
  const date = value?.trim();
  if (!date) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))
    throw new Error("INVALID_DETAILS");
  return date;
}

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

// Work goes only to people who can change the project.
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
