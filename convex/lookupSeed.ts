import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";

/**
 * Synthetic room/system lookup data for development and the INC-004 human
 * gate. Internal only: run from the Convex dashboard or CLI, never the client.
 *
 *   npx convex run lookupSeed:seedSyntheticProject
 *
 * Creates one clearly labelled synthetic project (about 40 records over three
 * rooms and four systems) with duplicate tags, a missing source, a superseded
 * value, pending proposals, an unsourced draft, and records with gaps.
 */
export const PROJECT_NAME = "DC-1 Synthetic Data Centre (lookup demo)";
const ACTOR_LABEL = "Synthetic seed";

type Value = string | number | boolean;
type Spec = [field: string, value: Value, unit?: string];
type Item = {
  tag?: string;
  type: string;
  discipline?: string;
  buildingArea?: string;
  room?: string;
  system?: string;
  location?: string;
  description?: string;
  specs?: Spec[];
};

const HALL_A = "Data Hall A";
const HALL_B = "Data Hall B";
const PLANT = "Mechanical Plant Room";
const AREA = "Building 1";

function crah(room: string, tag: string, capacity = 110): Item {
  return {
    tag,
    type: "CRAH",
    discipline: "Mechanical",
    buildingArea: AREA,
    room,
    system: "CRAH cooling",
    specs: [
      ["model", "SynthAir CW-110"],
      ["cooling capacity", capacity, "kW"],
      ["airflow", 8.2, "m³/s"],
      ["electrical", "400/3/50"],
      ["fla", 14.5, "A"],
    ],
  };
}

function items(): Item[] {
  const list: Item[] = [];
  for (let i = 1; i <= 8; i += 1) list.push(crah(HALL_A, `CRAH-A-0${i}`));
  for (let i = 1; i <= 7; i += 1)
    list.push(crah(HALL_B, `CRAH-B-0${i}`, i === 2 ? 110 : 105));
  // Duplicate tag: two schedule rows both say CRAH-B-04.
  list.push({ ...crah(HALL_B, "CRAH-B-04", 105), location: "Row 4, west end" });
  for (let i = 1; i <= 3; i += 1)
    list.push({
      tag: `CH-${i}`,
      type: "Chiller",
      discipline: "Mechanical",
      buildingArea: AREA,
      room: PLANT,
      system: "Chilled water",
      specs: [
        ["model", "SynthChill WC-1200"],
        ["cooling capacity", 1200, "kW"],
        ["efficiency", 0.55, "kW/ton"],
        ["electrical", "400/3/50"],
        ["refrigerant", "R-1234ze"],
      ],
    });
  for (let i = 1; i <= 4; i += 1)
    list.push({
      tag: `CHWP-${i}`,
      type: "Pump",
      discipline: "Mechanical",
      buildingArea: AREA,
      room: PLANT,
      system: "Chilled water",
      specs: [
        ["model", "SynthFlow E-80"],
        ["flow", 52, "L/s"],
        ["head", 28, "m"],
        ["motor power", 22, "kW"],
        ["electrical", "400/3/50"],
      ],
    });
  for (let i = 1; i <= 3; i += 1)
    list.push({
      tag: `CWP-${i}`,
      type: "Pump",
      discipline: "Mechanical",
      buildingArea: AREA,
      room: PLANT,
      system: "Condenser water",
      specs: [
        ["model", "SynthFlow E-100"],
        ["flow", 68, "L/s"],
        ["head", 24, "m"],
        ["motor power", 30, "kW"],
        // Electrical deliberately left without a value (gap).
      ],
    });
  for (let i = 1; i <= 3; i += 1)
    list.push({
      tag: `CT-${i}`,
      type: "Cooling tower",
      discipline: "Mechanical",
      buildingArea: AREA,
      room: PLANT,
      system: "Condenser water",
      location: "Roof, served from plant room",
      specs: [
        ["model", "SynthTower XT-3"],
        ["heat rejection", 1500, "kW"],
        ["fan motor power", 15, "kW"],
      ],
    });
  list.push(
    {
      tag: "AHU-1",
      type: "AHU",
      discipline: "Mechanical",
      buildingArea: AREA,
      room: PLANT,
      system: "Ventilation",
      specs: [
        ["model", "SynthAHU M-20"],
        ["supply airflow", 4.5, "m³/s"],
        ["cooling capacity", 85, "kW"],
        ["heating capacity", 40, "kW"],
        ["electrical", "400/3/50"],
      ],
    },
    {
      tag: "AHU-2",
      type: "AHU",
      // Discipline missing on purpose (gap).
      buildingArea: AREA,
      room: PLANT,
      system: "Ventilation",
      specs: [
        ["model", "SynthAHU M-20"],
        ["supply airflow", 4.5, "m³/s"],
        ["cooling capacity", 85, "kW"],
      ],
    },
  );
  for (let i = 1; i <= 4; i += 1)
    list.push({
      tag: `EF-${i}`,
      type: "Exhaust fan",
      discipline: "Mechanical",
      buildingArea: AREA,
      room: i <= 2 ? HALL_A : HALL_B,
      system: "Ventilation",
      specs:
        i === 4
          ? []
          : [
              ["model", "SynthFan AX-500"],
              ["airflow", 1.2, "m³/s"],
              ["static pressure", 250, "Pa"],
              ["motor power", 1.5, "kW"],
              ["electrical", "230/1/50"],
            ],
    });
  // No room and no system yet: must appear under "Unassigned".
  list.push({
    type: "Pump",
    description: "Spare condensate pump, location to be confirmed",
    discipline: "Mechanical",
  });
  return list;
}

async function insertSource(
  ctx: MutationCtx,
  scope: {
    firmId: Id<"firms">;
    projectId: Id<"projects">;
    actor: string;
  },
  source: {
    title: string;
    revision: string;
    sourceDate: string;
    citation: string;
    checks: {
      status: "available" | "missing" | "superseded";
      reason: string;
    }[];
  },
) {
  const now = Date.now();
  const sourceId = await ctx.db.insert("projectSources", {
    firmId: scope.firmId,
    projectId: scope.projectId,
    title: source.title,
    revision: source.revision,
    sourceDate: source.sourceDate,
    citation: source.citation,
    createdBy: scope.actor,
    createdAt: now,
  });
  const checkIds: Id<"projectSourceChecks">[] = [];
  for (const check of source.checks)
    checkIds.push(
      await ctx.db.insert("projectSourceChecks", {
        firmId: scope.firmId,
        projectId: scope.projectId,
        sourceId,
        status: check.status,
        reason: check.reason,
        actor: scope.actor,
        actorLabel: ACTOR_LABEL,
        checkedAt: now,
      }),
    );
  return { sourceId, firstCheckId: checkIds[0] };
}

export const seedSyntheticProject = internalMutation({
  args: { firmId: v.optional(v.id("firms")) },
  returns: v.object({
    projectId: v.id("projects"),
    created: v.boolean(),
    records: v.number(),
  }),
  handler: async (ctx, args) => {
    const firms = args.firmId
      ? [await ctx.db.get(args.firmId)]
      : await ctx.db.query("firms").take(2);
    if (firms.length !== 1 || !firms[0])
      throw new Error(
        "Pass firmId: the deployment has no firm or more than one firm.",
      );
    const firm = firms[0];
    const existing = (
      await ctx.db
        .query("projects")
        .withIndex("by_firm", (q) => q.eq("firmId", firm._id))
        .take(500)
    ).find((project) => project.name === PROJECT_NAME);
    if (existing) {
      const records = await ctx.db
        .query("projectEquipment")
        .withIndex("by_project", (q) => q.eq("projectId", existing._id))
        .take(500);
      return {
        projectId: existing._id,
        created: false,
        records: records.length,
      };
    }

    const actor = firm.ownerSubject;
    const now = Date.now();
    const projectId = await ctx.db.insert("projects", {
      firmId: firm._id,
      name: PROJECT_NAME,
      siteName: "Synthetic site (not real data)",
      createdBy: actor,
      createdAt: now,
    });
    const scope = { firmId: firm._id, projectId, actor };

    // Synthetic deadlines around today so the project timeline has content.
    const inDays = (days: number) =>
      new Date(now + days * 86_400_000).toISOString().slice(0, 10);
    for (const [kind, title, days, done] of [
      ["client_review", "Concept review with client", -30, true],
      ["permit", "Building permit submission", 21, false],
      ["tender", "Tender issue", 60, false],
      ["ifc", "Issue for construction", 100, false],
    ] as const)
      await ctx.db.insert("projectMilestones", {
        firmId: firm._id,
        projectId,
        kind,
        title,
        date: inDays(days),
        status: done ? "done" : "planned",
        doneDate: done ? inDays(days) : undefined,
        createdBy: actor,
        createdAt: now,
        updatedAt: now,
      });

    const scheduleB = await insertSource(ctx, scope, {
      title: "M-601 Mechanical equipment schedule",
      revision: "Rev B",
      sourceDate: "2026-08-14",
      citation: "Sheet M-601, CRAH table",
      checks: [
        {
          status: "available",
          reason: "Checked on the synthetic drawing register.",
        },
        { status: "superseded", reason: "Replaced by Rev C." },
      ],
    });
    const scheduleC = await insertSource(ctx, scope, {
      title: "M-601 Mechanical equipment schedule",
      revision: "Rev C",
      sourceDate: "2026-10-02",
      citation: "Sheet M-601, all tables",
      checks: [
        {
          status: "available",
          reason: "Checked on the synthetic drawing register.",
        },
      ],
    });
    const chillerSubmittal = await insertSource(ctx, scope, {
      title: "Chiller submittal SUB-CH-01",
      revision: "Rev 1",
      sourceDate: "2026-09-20",
      citation: "Pages 4-6, performance data",
      checks: [
        {
          status: "available",
          reason: "Opened in the synthetic submittal log.",
        },
        { status: "missing", reason: "File no longer in the submittal log." },
      ],
    });
    const scheduleD = await insertSource(ctx, scope, {
      title: "M-601 Mechanical equipment schedule",
      revision: "Rev D (draft)",
      sourceDate: "2026-10-21",
      citation: "Sheet M-601, CRAH table",
      checks: [],
    });

    let stamp = 0;
    const revise = async (
      equipmentId: Id<"projectEquipment">,
      [field, value, unit]: Spec,
      sourceId: Id<"projectSources"> | undefined,
      approveWith?: Id<"projectSourceChecks">,
      reason = "Synthetic schedule value.",
    ) => {
      stamp += 1;
      const revisionId = await ctx.db.insert("projectSpecRevisions", {
        firmId: firm._id,
        projectId,
        equipmentId,
        field,
        value,
        valueType:
          typeof value === "number"
            ? "number"
            : typeof value === "boolean"
              ? "boolean"
              : "text",
        unit,
        sourceId,
        reason,
        createdBy: actor,
        createdByLabel: ACTOR_LABEL,
        createdAt: now + stamp,
      });
      if (!approveWith) return;
      const previous = (
        await ctx.db
          .query("projectSpecApprovals")
          .withIndex("by_equipment", (q) => q.eq("equipmentId", equipmentId))
          .order("desc")
          .take(200)
      ).find((approval) => approval.field === field);
      await ctx.db.insert("projectSpecApprovals", {
        firmId: firm._id,
        projectId,
        equipmentId,
        field,
        revisionId,
        previousApprovalId: previous?._id,
        sourceCheckId: approveWith,
        reason: "Synthetic approval for the lookup demo.",
        reviewedBy: actor,
        reviewedByLabel: ACTOR_LABEL,
        reviewedAt: now + stamp,
      });
    };

    const list = items();
    for (const item of list) {
      const equipmentId = await ctx.db.insert("projectEquipment", {
        firmId: firm._id,
        projectId,
        equipmentTag: item.tag,
        discipline: item.discipline,
        equipmentType: item.type,
        description: item.description,
        buildingArea: item.buildingArea,
        room: item.room,
        system: item.system,
        location: item.location,
        createdBy: actor,
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert("projectEquipmentEvents", {
        firmId: firm._id,
        projectId,
        equipmentId,
        action: "created",
        actor,
        occurredAt: now,
      });
      const isChiller = item.type === "Chiller";
      const source = isChiller ? chillerSubmittal : scheduleC;

      // Superseded value: CRAH-A-01 capacity was 100 kW at Rev B.
      if (item.tag === "CRAH-A-01")
        await revise(
          equipmentId,
          ["cooling capacity", 100, "kW"],
          scheduleB.sourceId,
          scheduleB.firstCheckId,
          "Rev B schedule value.",
        );
      for (const spec of item.specs ?? []) {
        // EF-3 airflow is an unsourced draft only.
        if (item.tag === "EF-3" && spec[0] === "airflow") {
          await revise(
            equipmentId,
            spec,
            undefined,
            undefined,
            "Verbal note from site, no document yet.",
          );
          continue;
        }
        await revise(equipmentId, spec, source.sourceId, source.firstCheckId);
      }
      // Pending proposal beside the current value.
      if (item.tag === "CRAH-B-02")
        await revise(
          equipmentId,
          ["cooling capacity", 120, "kW"],
          scheduleD.sourceId,
          undefined,
          "Rev D draft increases capacity; awaiting review.",
        );
    }
    return { projectId, created: true, records: list.length };
  },
});
