import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { query } from "./_generated/server";
import {
  isEnterprise,
  projectAccessFor,
  requireFirmMembership,
} from "./access";

/**
 * Capacity planning (decision 23): how much of each person's time is booked
 * on projects over the next eight weeks, from `projectAllocations`.
 *
 * Who sees whom: Enterprise sees everyone; a Segment Lead sees the people in
 * their segments; everyone else sees only their own load.
 */

const WEEKS = 8;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_MEMBERS = 500;
const MAX_ALLOCATIONS = 2000;

function addDays(day: string, days: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week that holds `day`. */
export function weekStart(day: string) {
  const d = new Date(`${day}T00:00:00Z`);
  return addDays(day, -((d.getUTCDay() + 6) % 7));
}

export const overview = query({
  args: { firmId: v.id("firms"), today: v.string() },
  handler: async (ctx, args) => {
    const { identity, membership } = await requireFirmMembership(
      ctx,
      args.firmId,
    );
    if (!DATE.test(args.today)) throw new Error("INVALID_DATE");

    const enterprise = isEnterprise(membership.role);
    const mySegments = new Set<string>(membership.segmentIds ?? []);
    const scope = enterprise
      ? ("company" as const)
      : membership.role === "segment_lead"
        ? ("segments" as const)
        : ("self" as const);

    const members = (
      await ctx.db
        .query("memberships")
        .withIndex("by_firm_and_subject", (q) => q.eq("firmId", args.firmId))
        .take(MAX_MEMBERS)
    ).filter((m) => m.status === "active");
    const segments = await ctx.db
      .query("segments")
      .withIndex("by_firm", (q) => q.eq("firmId", args.firmId))
      .take(100);
    const segmentName = new Map(segments.map((s) => [s._id, s.name]));

    const visible = members.filter((m) =>
      scope === "company"
        ? !isEnterprise(m.role)
        : scope === "segments"
          ? (m.segmentIds ?? []).some((id) => mySegments.has(id))
          : m.subject === identity.subject,
    );
    const subjects = new Set(visible.map((m) => m.subject));

    const first = weekStart(args.today);
    const weeks = Array.from({ length: WEEKS }, (_, i) =>
      addDays(first, i * 7),
    );
    const last = addDays(first, WEEKS * 7 - 1);

    const allocations = (
      await ctx.db
        .query("projectAllocations")
        .withIndex("by_firm", (q) => q.eq("firmId", args.firmId))
        .take(MAX_ALLOCATIONS)
    ).filter(
      (a) =>
        subjects.has(a.subject) && a.startDate <= last && a.endDate >= first,
    );

    const projectCache = new Map<
      Id<"projects">,
      { doc: Doc<"projects"> | null; canOpen: boolean }
    >();
    const project = async (id: Id<"projects">) => {
      let hit = projectCache.get(id);
      if (!hit) {
        const doc = await ctx.db.get(id);
        const canOpen =
          doc !== null &&
          (await projectAccessFor(ctx, membership, doc)).level !== "none";
        hit = { doc, canOpen };
        projectCache.set(id, hit);
      }
      return hit;
    };

    type Row = {
      projectId: Id<"projects">;
      name: string;
      canOpen: boolean;
      segment: string | null;
      borrowed: boolean;
      percent: number;
      startDate: string;
      endDate: string;
      weeks: number[];
    };
    const people = [];
    for (const person of visible) {
      const rows: Row[] = [];
      for (const a of allocations.filter((x) => x.subject === person.subject)) {
        const { doc, canOpen } = await project(a.projectId);
        if (!doc || doc.firmId !== args.firmId) continue;
        rows.push({
          projectId: doc._id,
          name: doc.name,
          canOpen,
          segment: doc.segmentId
            ? (segmentName.get(doc.segmentId) ?? null)
            : null,
          borrowed: Boolean(
            doc.segmentId &&
            (person.segmentIds?.length ?? 0) > 0 &&
            !person.segmentIds!.includes(doc.segmentId),
          ),
          percent: a.percent,
          startDate: a.startDate,
          endDate: a.endDate,
          weeks: weeks.map((monday) =>
            a.startDate <= addDays(monday, 6) && a.endDate >= monday
              ? a.percent
              : 0,
          ),
        });
      }
      rows.sort(
        (x, y) => y.percent - x.percent || x.name.localeCompare(y.name),
      );
      people.push({
        subject: person.subject,
        name: person.name ?? person.email ?? "Team member",
        role: person.role,
        segments: (person.segmentIds ?? [])
          .map((id) => segmentName.get(id))
          .filter((name): name is string => Boolean(name)),
        isMe: person.subject === identity.subject,
        weeks: weeks.map((_, i) =>
          rows.reduce((sum, row) => sum + row.weeks[i], 0),
        ),
        projects: rows,
      });
    }
    people.sort(
      (a, b) => Number(b.isMe) - Number(a.isMe) || a.name.localeCompare(b.name),
    );

    // Projects in scope with nobody booked on them over the eight weeks.
    let unstaffed: { projectId: Id<"projects">; name: string }[] = [];
    if (scope !== "self") {
      const staffed = new Set(
        (
          await ctx.db
            .query("projectAllocations")
            .withIndex("by_firm", (q) => q.eq("firmId", args.firmId))
            .take(MAX_ALLOCATIONS)
        )
          .filter((a) => a.startDate <= last && a.endDate >= first)
          .map((a) => a.projectId as string),
      );
      const projects = await ctx.db
        .query("projects")
        .withIndex("by_firm", (q) => q.eq("firmId", args.firmId))
        .take(200);
      unstaffed = projects
        .filter(
          (p) =>
            (p.status ?? "active") === "active" &&
            !staffed.has(p._id) &&
            (scope === "company" ||
              (p.segmentId !== undefined && mySegments.has(p.segmentId))),
        )
        .map((p) => ({ projectId: p._id, name: p.name }));
    }

    return {
      scope,
      scopeLabel:
        scope === "company"
          ? "Company"
          : scope === "segments"
            ? [...mySegments]
                .map((id) => segmentName.get(id as Id<"segments">))
                .filter(Boolean)
                .join(" and ") || "Your segments"
            : "Your load",
      weeks,
      people,
      unstaffed,
    };
  },
});
