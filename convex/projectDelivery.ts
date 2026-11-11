import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import {
  type FirmRole,
  requireFirmMembership,
  requireFirmRole,
  requireProjectAccess,
  subjectHasProjectAccess,
  memberLabel,
} from "./access";
import {
  dateChecked,
  deliverableIn,
  impactStatus,
  labelOf,
  ownerChecked,
  text,
} from "./projectImpact";

// Design stages and deliverable assignments (INC-007). Stage and deliverable
// templates are copied into a project when instantiated, so editing a template
// or a project's stages never touches another project or finished work. This
// is a coordination view by stage and deliverable, not a Kanban board.

type Scope = { firmId: Id<"firms">; projectId: Id<"projects"> };
type Identity = { subject: string; name?: string; email?: string };
type Template = {
  ref: string;
  name: string;
  version: number;
  source: "starter" | "firm";
  stages: {
    name: string;
    deliverables: { title: string; discipline?: string }[];
  }[];
};

const MAX_LISTED = 200;
const MAX_STAGES = 30;
const projectScope = { firmId: v.id("firms"), projectId: v.id("projects") };

// Editable starting points. Nothing is forced on a project: instantiate, then
// rename, add or drop stages and deliverables.
const STARTERS: Template[] = [
  {
    ref: "starter:mechanical",
    name: "Mechanical design (starter)",
    version: 1,
    source: "starter",
    stages: [
      {
        name: "Concept",
        deliverables: [
          {
            title: "Design basis and load assumptions",
            discipline: "Mechanical",
          },
          { title: "Cooling concept schematic", discipline: "Mechanical" },
        ],
      },
      {
        name: "Design development",
        deliverables: [
          { title: "Equipment schedule", discipline: "Mechanical" },
          { title: "Cooling layout plans", discipline: "Mechanical" },
          { title: "Piping and flow diagrams", discipline: "Mechanical" },
        ],
      },
      {
        name: "Construction documents",
        deliverables: [
          { title: "Mechanical plans and sections", discipline: "Mechanical" },
          {
            title: "Mechanical specification sections",
            discipline: "Mechanical",
          },
        ],
      },
    ],
  },
  {
    ref: "starter:electrical",
    name: "Electrical design (starter)",
    version: 1,
    source: "starter",
    stages: [
      {
        name: "Concept",
        deliverables: [
          {
            title: "Load schedule and demand estimate",
            discipline: "Electrical",
          },
        ],
      },
      {
        name: "Design development",
        deliverables: [
          { title: "Single-line diagram", discipline: "Electrical" },
          { title: "Panel and equipment schedules", discipline: "Electrical" },
        ],
      },
      {
        name: "Construction documents",
        deliverables: [
          { title: "Electrical plans", discipline: "Electrical" },
          {
            title: "Electrical specification sections",
            discipline: "Electrical",
          },
        ],
      },
    ],
  },
];

const stagesValidator = v.array(
  v.object({
    name: v.string(),
    deliverables: v.array(
      v.object({ title: v.string(), discipline: v.optional(v.string()) }),
    ),
  }),
);

function cleanStages(stages: Template["stages"]) {
  if (!stages.length || stages.length > MAX_STAGES)
    throw new Error("INVALID_DETAILS");
  return stages.map((stage) => {
    if (stage.deliverables.length > 100) throw new Error("INVALID_DETAILS");
    return {
      name: text(stage.name, 100, true)!,
      deliverables: stage.deliverables.map((item) => ({
        title: text(item.title, 200, true)!,
        discipline: text(item.discipline, 100),
      })),
    };
  });
}

async function firmTemplates(ctx: QueryCtx, firmId: Id<"firms">) {
  const rows = await ctx.db
    .query("projectStageTemplates")
    .withIndex("by_firm_and_key", (q) => q.eq("firmId", firmId))
    .take(500);
  const latest = new Map<string, Doc<"projectStageTemplates">>();
  for (const row of rows) {
    const known = latest.get(row.key);
    if (!known || known.version < row.version) latest.set(row.key, row);
  }
  return [...latest.values()].map((row): Template => ({
    ref: row._id,
    name: row.name,
    version: row.version,
    source: "firm",
    stages: row.stages,
  }));
}

export const templates = query({
  args: { firmId: v.id("firms") },
  handler: async (ctx, args) => {
    const { membership } = await requireFirmMembership(ctx, args.firmId);
    return {
      canSave: canSaveTemplates(membership.role),
      templates: [...STARTERS, ...(await firmTemplates(ctx, args.firmId))],
    };
  },
});

// Saves a firm template. Saving under an existing name adds a new version;
// earlier versions, and projects built from them, are unchanged.
// Firm-wide stage templates: Enterprise and Segment Leads.
function canSaveTemplates(role: FirmRole) {
  return role === "owner" || role === "admin" || role === "segment_lead";
}

export const saveTemplate = mutation({
  args: { firmId: v.id("firms"), name: v.string(), stages: stagesValidator },
  returns: v.id("projectStageTemplates"),
  handler: async (ctx, args) => {
    const { identity } = await requireFirmRole(ctx, args.firmId, [
      "owner",
      "admin",
      "segment_lead",
    ]);
    const name = text(args.name, 100, true)!;
    const key = name.toLowerCase().replace(/\s+/g, " ");
    const earlier = await ctx.db
      .query("projectStageTemplates")
      .withIndex("by_firm_and_key", (q) =>
        q.eq("firmId", args.firmId).eq("key", key),
      )
      .take(200);
    return ctx.db.insert("projectStageTemplates", {
      firmId: args.firmId,
      key,
      version: earlier.reduce((max, row) => Math.max(max, row.version), 0) + 1,
      name,
      stages: cleanStages(args.stages),
      createdBy: identity.subject,
      createdAt: Date.now(),
    });
  },
});

export async function logEvent(
  ctx: MutationCtx,
  deliverable: Doc<"projectDeliverables">,
  action: Doc<"projectDeliverableEvents">["action"],
  identity: Identity,
  change: { from?: string; to?: string; reason?: string } = {},
) {
  await ctx.db.insert("projectDeliverableEvents", {
    firmId: deliverable.firmId,
    projectId: deliverable.projectId,
    deliverableId: deliverable._id,
    action,
    ...change,
    actor: identity.subject,
    actorLabel: labelOf(identity),
    occurredAt: Date.now(),
  });
}

async function stageIn(
  ctx: QueryCtx,
  scope: Scope,
  stageId: Id<"projectStages">,
) {
  const stage = await ctx.db.get(stageId);
  if (!stage || stage.projectId !== scope.projectId)
    throw new Error("FORBIDDEN");
  return stage;
}

export const instantiate = mutation({
  args: { ...projectScope, templateRef: v.string() },
  returns: v.object({ stages: v.number(), deliverables: v.number() }),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const template = (
      [...STARTERS, ...(await firmTemplates(ctx, args.firmId))] as Template[]
    ).find((item) => item.ref === args.templateRef);
    // A firm template may be picked at an older version by id; look it up.
    let chosen = template;
    if (!chosen && !args.templateRef.startsWith("starter:")) {
      const row = await ctx.db.get(
        args.templateRef as Id<"projectStageTemplates">,
      );
      if (row && row.firmId === args.firmId)
        chosen = {
          ref: row._id,
          name: row.name,
          version: row.version,
          source: "firm",
          stages: row.stages,
        };
    }
    if (!chosen) throw new Error("FORBIDDEN");
    const existing = await ctx.db
      .query("projectStages")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(MAX_STAGES + 1);
    if (existing.length + chosen.stages.length > MAX_STAGES)
      throw new Error("RECORD_LIMIT_REACHED");
    const now = Date.now();
    let deliverables = 0;
    let order = existing.reduce((max, row) => Math.max(max, row.order), 0);
    for (const stage of chosen.stages) {
      order += 1;
      const stageId = await ctx.db.insert("projectStages", {
        firmId: args.firmId,
        projectId: args.projectId,
        name: stage.name,
        order,
        templateId:
          chosen.source === "firm"
            ? (chosen.ref as Id<"projectStageTemplates">)
            : undefined,
        templateRef: chosen.ref,
        templateVersion: chosen.version,
        createdBy: identity.subject,
        createdAt: now,
      });
      for (const item of stage.deliverables) {
        const id = await ctx.db.insert("projectDeliverables", {
          firmId: args.firmId,
          projectId: args.projectId,
          title: item.title,
          discipline: item.discipline,
          stageId,
          workStatus: "not_started",
          rooms: [],
          systems: [],
          equipmentIds: [],
          active: true,
          createdBy: identity.subject,
          createdAt: now,
          updatedAt: now,
        });
        await logEvent(ctx, (await ctx.db.get(id))!, "created", identity, {
          reason: `From ${chosen.name} v${chosen.version}`,
        });
        deliverables += 1;
      }
    }
    return { stages: chosen.stages.length, deliverables };
  },
});

export const addStage = mutation({
  args: { ...projectScope, name: v.string() },
  returns: v.id("projectStages"),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const existing = await ctx.db
      .query("projectStages")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(MAX_STAGES + 1);
    if (existing.length >= MAX_STAGES) throw new Error("RECORD_LIMIT_REACHED");
    return ctx.db.insert("projectStages", {
      firmId: args.firmId,
      projectId: args.projectId,
      name: text(args.name, 100, true)!,
      order: existing.reduce((max, row) => Math.max(max, row.order), 0) + 1,
      createdBy: identity.subject,
      createdAt: Date.now(),
    });
  },
});

export const renameStage = mutation({
  args: { ...projectScope, stageId: v.id("projectStages"), name: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "edit");
    const stage = await stageIn(ctx, args, args.stageId);
    await ctx.db.patch(stage._id, { name: text(args.name, 100, true)! });
    return null;
  },
});

// Changes who owns or reviews a deliverable, when it is due, or which stage it
// sits in. Every change is logged with the old value. A deliverable whose
// output was accepted is closed to reassignment.
export const assign = mutation({
  args: {
    ...projectScope,
    deliverableId: v.id("projectDeliverables"),
    ownerSubject: v.optional(v.union(v.string(), v.null())),
    reviewerSubject: v.optional(v.union(v.string(), v.null())),
    dueDate: v.optional(v.union(v.string(), v.null())),
    stageId: v.optional(v.union(v.id("projectStages"), v.null())),
    reason: v.optional(v.string()),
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
    if (deliverable.workStatus === "accepted")
      throw new Error("DELIVERABLE_COMPLETED");
    const reason = text(args.reason, 500);
    const patch: Partial<Doc<"projectDeliverables">> = {
      updatedAt: Date.now(),
    };
    const changes: [
      Doc<"projectDeliverableEvents">["action"],
      string | undefined,
      string | undefined,
    ][] = [];
    if (args.ownerSubject !== undefined) {
      const owner = await ownerChecked(
        ctx,
        args,
        args.ownerSubject ?? undefined,
      );
      if (owner.subject !== deliverable.ownerSubject) {
        patch.ownerSubject = owner.subject;
        patch.ownerLabel = owner.label;
        changes.push(["owner_changed", deliverable.ownerLabel, owner.label]);
      }
    }
    if (args.reviewerSubject !== undefined) {
      const reviewer = await ownerChecked(
        ctx,
        args,
        args.reviewerSubject ?? undefined,
      );
      if (reviewer.subject !== deliverable.reviewerSubject) {
        patch.reviewerSubject = reviewer.subject;
        patch.reviewerLabel = reviewer.label;
        changes.push([
          "reviewer_changed",
          deliverable.reviewerLabel,
          reviewer.label,
        ]);
      }
    }
    if (args.dueDate !== undefined) {
      const due = dateChecked(args.dueDate ?? undefined);
      if (due !== deliverable.dueDate) {
        patch.dueDate = due;
        changes.push(["due_date_changed", deliverable.dueDate, due]);
      }
    }
    if (args.stageId !== undefined) {
      const stage = args.stageId
        ? await stageIn(ctx, args, args.stageId)
        : null;
      if ((stage?._id ?? undefined) !== deliverable.stageId) {
        const previous = deliverable.stageId
          ? (await ctx.db.get(deliverable.stageId))?.name
          : undefined;
        patch.stageId = stage?._id;
        changes.push(["stage_changed", previous, stage?.name]);
      }
    }
    if (!changes.length) return null;
    await ctx.db.patch(deliverable._id, patch);
    for (const [action, from, to] of changes)
      await logEvent(ctx, deliverable, action, identity, { from, to, reason });
    return null;
  },
});

// Owner (or a reviewer/administrator) moves work between not started and in
// progress. Submission and acceptance have their own review steps.
export const setWorkStatus = mutation({
  args: {
    ...projectScope,
    deliverableId: v.id("projectDeliverables"),
    status: v.union(v.literal("not_started"), v.literal("in_progress")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity, manager, reviewer } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "view",
    );
    const deliverable = await deliverableIn(ctx, args, args.deliverableId);
    if (deliverable.ownerSubject !== identity.subject && !reviewer && !manager)
      throw new Error("FORBIDDEN");
    const from = deliverable.workStatus ?? "not_started";
    if (from !== "not_started" && from !== "in_progress" && from !== "returned")
      throw new Error("DELIVERABLE_COMPLETED");
    if (from === args.status) return null;
    await ctx.db.patch(deliverable._id, {
      workStatus: args.status,
      updatedAt: Date.now(),
    });
    await logEvent(ctx, deliverable, "status_changed", identity, {
      from,
      to: args.status,
    });
    return null;
  },
});

async function ownerState(
  ctx: QueryCtx,
  scope: Scope,
  cache: Map<string, boolean>,
  subject: string | undefined,
) {
  if (!subject) return true;
  const known = cache.get(subject);
  if (known !== undefined) return known;
  const ok = await subjectHasProjectAccess(
    ctx,
    scope.firmId,
    scope.projectId,
    subject,
  );
  cache.set(subject, ok);
  return ok;
}

function dueState(deliverable: Doc<"projectDeliverables">, today: string) {
  return Boolean(
    deliverable.dueDate &&
    deliverable.dueDate < today &&
    deliverable.workStatus !== "accepted",
  );
}

export const matrix = query({
  args: { ...projectScope, today: v.string() },
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "view");
    const today = dateChecked(args.today)!;
    const stages = await ctx.db
      .query("projectStages")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(MAX_STAGES);
    stages.sort((a, b) => a.order - b.order);
    const deliverables = await ctx.db
      .query("projectDeliverables")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(MAX_LISTED);
    const impacts = await impactStatus(ctx, args.projectId);
    const cache = new Map<string, boolean>();
    const view = async (deliverable: Doc<"projectDeliverables">) => {
      const ownerActive = await ownerState(
        ctx,
        args,
        cache,
        deliverable.ownerSubject,
      );
      const reviewerActive = await ownerState(
        ctx,
        args,
        cache,
        deliverable.reviewerSubject,
      );
      return {
        ...deliverable,
        workStatus: deliverable.workStatus ?? ("not_started" as const),
        overdue: dueState(deliverable, today),
        unresolvedImpacts: impacts.counts.get(deliverable._id) ?? 0,
        needsReassignment: !ownerActive || !reviewerActive,
      };
    };
    const all = await Promise.all(
      deliverables.filter((d) => d.active).map(view),
    );
    const byStage = (stageId: Id<"projectStages"> | undefined) =>
      all
        .filter((item) => item.stageId === stageId)
        .sort(
          (a, b) =>
            (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
            a.title.localeCompare(b.title),
        );
    const members = await ctx.db
      .query("memberships")
      .withIndex("by_firm_and_subject", (q) => q.eq("firmId", args.firmId))
      .take(200);
    const people = [];
    for (const member of members) {
      if (
        member.status === "active" &&
        (await ownerState(ctx, args, cache, member.subject))
      )
        people.push({
          subject: member.subject,
          label: memberLabel(member, "Member"),
        });
    }
    return {
      canManage: true,
      people,
      stages: stages.map((stage) => ({
        ...stage,
        deliverables: byStage(stage._id),
      })),
      unstaged: byStage(undefined),
    };
  },
});

export const history = query({
  args: { ...projectScope, deliverableId: v.id("projectDeliverables") },
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "view");
    await deliverableIn(ctx, args, args.deliverableId);
    return ctx.db
      .query("projectDeliverableEvents")
      .withIndex("by_deliverable", (q) =>
        q.eq("deliverableId", args.deliverableId),
      )
      .take(100);
  },
});

// The signed-in person's own assignments across the firm's projects, grouped
// by the client by project and stage. Someone who can no longer open a project
// no longer sees its work.
export const myWork = query({
  args: { firmId: v.id("firms"), today: v.string() },
  handler: async (ctx, args) => {
    const { identity } = await requireFirmMembership(ctx, args.firmId);
    const today = dateChecked(args.today)!;
    const owned = await ctx.db
      .query("projectDeliverables")
      .withIndex("by_firm_and_owner", (q) =>
        q.eq("firmId", args.firmId).eq("ownerSubject", identity.subject),
      )
      .take(MAX_LISTED);
    const reviewing = await ctx.db
      .query("projectDeliverables")
      .withIndex("by_firm_and_reviewer", (q) =>
        q.eq("firmId", args.firmId).eq("reviewerSubject", identity.subject),
      )
      .take(MAX_LISTED);
    const rows = new Map<
      string,
      {
        deliverable: Doc<"projectDeliverables">;
        roles: ("owner" | "reviewer")[];
      }
    >();
    for (const [list, role] of [
      [owned, "owner"],
      [reviewing, "reviewer"],
    ] as const)
      for (const deliverable of list) {
        if (!deliverable.active || deliverable.workStatus === "accepted")
          continue;
        const row = rows.get(deliverable._id) ?? { deliverable, roles: [] };
        row.roles.push(role);
        rows.set(deliverable._id, row);
      }
    const access = new Map<Id<"projects">, boolean>();
    const projects = new Map<Id<"projects">, string>();
    const items = [];
    for (const { deliverable, roles } of rows.values()) {
      let ok = access.get(deliverable.projectId);
      if (ok === undefined) {
        ok = await subjectHasProjectAccess(
          ctx,
          args.firmId,
          deliverable.projectId,
          identity.subject,
        );
        access.set(deliverable.projectId, ok);
      }
      if (!ok) continue;
      if (!projects.has(deliverable.projectId))
        projects.set(
          deliverable.projectId,
          (await ctx.db.get(deliverable.projectId))?.name ?? "Project",
        );
      const stage = deliverable.stageId
        ? await ctx.db.get(deliverable.stageId)
        : null;
      const equipment = [];
      for (const id of deliverable.equipmentIds.slice(0, 5)) {
        const item = await ctx.db.get(id);
        if (item)
          equipment.push({
            _id: item._id,
            label: item.equipmentTag || item.equipmentType || "Equipment",
          });
      }
      items.push({
        deliverableId: deliverable._id,
        projectId: deliverable.projectId,
        projectName: projects.get(deliverable.projectId)!,
        stageName: stage?.name,
        stageOrder: stage?.order ?? 9999,
        title: deliverable.title,
        discipline: deliverable.discipline,
        roles,
        dueDate: deliverable.dueDate,
        overdue: dueState(deliverable, today),
        workStatus: deliverable.workStatus ?? ("not_started" as const),
        rooms: deliverable.rooms,
        systems: deliverable.systems,
        equipment,
      });
    }
    items.sort(
      (a, b) =>
        a.projectName.localeCompare(b.projectName) ||
        a.stageOrder - b.stageOrder ||
        (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
    );
    return items;
  },
});
