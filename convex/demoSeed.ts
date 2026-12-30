/**
 * Synthetic demo company used by the local preview and the hosted demo.
 * Nothing here is real data.
 *
 * The seed runs inside one mutation context. Where it needs a person to
 * perform an action (so the normal access rules and change logs apply) it
 * calls the public function's handler with that person's identity.
 */
import type { UserIdentity } from "convex/server";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { seedSyntheticProject } from "./lookupSeed";
import * as projectChanges from "./projectChanges";
import * as projectDelivery from "./projectDelivery";
import * as projectDetails from "./projectDetails";
import * as projects from "./projects";
import * as segments from "./segments";
import { weekStart } from "./capacity";

export type DemoRoleKey =
  "enterprise" | "segmentLead" | "leadEngineer" | "engineer";

export type DemoPerson = {
  key: DemoRoleKey | "electrical";
  subject: string;
  email: string;
  name: string;
  role: "owner" | "segment_lead" | "lead_engineer" | "engineer";
};

/** The synthetic team. `subject` is replaced by a real sign-in id for demo logins. */
export const DEMO_PEOPLE: readonly DemoPerson[] = [
  {
    key: "enterprise",
    subject: "preview-owner",
    email: "owner@example.test",
    name: "Alex Morgan",
    role: "owner",
  },
  {
    key: "leadEngineer",
    subject: "preview-lead",
    email: "lead@example.test",
    name: "Priya Shah",
    role: "lead_engineer",
  },
  {
    key: "engineer",
    subject: "preview-reviewer",
    email: "reviewer@example.test",
    name: "Sam Okafor",
    role: "engineer",
  },
  {
    key: "segmentLead",
    subject: "preview-admin",
    email: "admin@example.test",
    name: "Jordan Lee",
    role: "segment_lead",
  },
  {
    key: "electrical",
    subject: "preview-electrical",
    email: "electrical@example.test",
    name: "Dana Ruiz",
    role: "engineer",
  },
];

export const DEMO_FIRM_NAME = "Northline Engineering (synthetic)";

type AnyHandler = (ctx: unknown, args: unknown) => Promise<unknown>;

/** Run a public function's handler as `person`, inside the current transaction. */
function as(ctx: MutationCtx, person: DemoPerson) {
  const identity: UserIdentity = {
    subject: person.subject,
    issuer: "aetos-demo-seed",
    tokenIdentifier: `aetos-demo-seed|${person.subject}`,
    email: person.email,
    name: person.name,
  };
  const actingCtx = {
    ...ctx,
    auth: { getUserIdentity: () => Promise.resolve(identity) },
  };
  return <T = unknown>(fn: unknown, args: Record<string, unknown>) =>
    (fn as { _handler: AnyHandler })._handler(actingCtx, args) as Promise<T>;
}

const isoDay = (offsetDays: number) =>
  new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);

function warn(step: string, error: unknown) {
  console.warn(`demo seed: ${step}: ${String(error).slice(0, 300)}`);
}

/**
 * Create the synthetic company, team, projects, deliverables, change
 * proposals. Expects an empty database.
 */
type MilestoneSeed = [
  Doc<"projectMilestones">["kind"],
  string,
  number,
  boolean,
];

/** Synthetic deadlines around today so the project timeline has content. */
async function seedMilestones(
  ctx: MutationCtx,
  scope: { firmId: Id<"firms">; projectId: Id<"projects"> },
  createdBy: string,
  rows: MilestoneSeed[],
) {
  const now = Date.now();
  const inDays = (days: number) =>
    new Date(now + days * 86_400_000).toISOString().slice(0, 10);
  for (const [kind, title, days, done] of rows)
    await ctx.db.insert("projectMilestones", {
      ...scope,
      kind,
      title,
      date: inDays(days),
      status: done ? "done" : "planned",
      doneDate: done ? inDays(days) : undefined,
      createdBy,
      createdAt: now,
      updatedAt: now,
    });
}

export async function seedDemo(
  ctx: MutationCtx,
  people: readonly DemoPerson[] = DEMO_PEOPLE,
) {
  const person = (key: DemoPerson["key"]) => {
    const found = people.find((p) => p.key === key);
    if (!found) throw new Error(`Demo seed: missing person ${key}`);
    return found;
  };
  const ownerP = person("enterprise");
  const leadP = person("leadEngineer");
  const reviewerP = person("engineer");
  const electricalP = person("electrical");
  const owner = as(ctx, ownerP);

  const now = Date.now();
  const firmId = await ctx.db.insert("firms", {
    name: DEMO_FIRM_NAME,
    ownerSubject: ownerP.subject,
    createdAt: now,
  });
  // Company > segments > projects (RBAC sheet, 2026-11-11).
  const mechanical = await ctx.db.insert("segments", {
    firmId,
    name: "Mechanical",
    createdBy: ownerP.subject,
    createdAt: now,
  });
  const electrical = await ctx.db.insert("segments", {
    firmId,
    name: "Electrical",
    createdBy: ownerP.subject,
    createdAt: now,
  });
  for (const p of people)
    await ctx.db.insert("memberships", {
      firmId,
      subject: p.subject,
      email: p.email,
      name: p.name,
      role: p.role,
      segmentIds:
        p.role === "owner"
          ? []
          : p.key === "electrical"
            ? [electrical]
            : [mechanical],
      status: "active",
      createdAt: now,
    });

  const seeded = (await (
    seedSyntheticProject as unknown as { _handler: AnyHandler }
  )._handler(ctx, { firmId })) as { projectId: Id<"projects"> };
  const projectId = seeded.projectId;
  const scope = { firmId, projectId };

  // The project sits in Mechanical; the Enterprise user and the Engineer /
  // Designer are on it (the engineer reviews deliverables and proposes
  // changes that need a lead's approval).
  await ctx.db.patch(projectId, { segmentId: mechanical });
  for (const member of [ownerP, reviewerP])
    await ctx.db.insert("projectMembers", {
      firmId,
      projectId,
      subject: member.subject,
      active: true,
      addedBy: ownerP.subject,
      addedAt: now,
    });
  await owner(projectDetails.update, {
    ...scope,
    name: "DC-1 Data Centre Fit-out",
    number: "NL-2041",
  });
  // The Lead Engineer leads the project day to day.
  await ctx.db.patch(projectId, { createdBy: leadP.subject });

  const plan: [string, string[]][] = [
    [
      "Concept",
      ["Design basis and load assumptions", "Cooling concept schematic"],
    ],
    [
      "Design development",
      [
        "Equipment schedule",
        "Cooling layout plans",
        "Piping and flow diagrams",
      ],
    ],
    [
      "Construction documents",
      ["Mechanical plans and sections", "Mechanical specification sections"],
    ],
  ];
  const deliverables: { _id: Id<"projectDeliverables"> }[] = [];
  for (const [stageName, titles] of plan) {
    const stageId = await owner<Id<"projectStages">>(projectDelivery.addStage, {
      ...scope,
      name: stageName,
    });
    for (const title of titles)
      deliverables.push({
        _id: await owner<Id<"projectDeliverables">>(
          projectDelivery.createDeliverable,
          { ...scope, title, discipline: "Mechanical", stageId },
        ),
      });
  }
  let offset = -6;
  for (const [index, deliverable] of deliverables.slice(0, 6).entries()) {
    await owner(projectDelivery.assign, {
      ...scope,
      deliverableId: deliverable._id,
      ownerSubject: index % 2 === 0 ? ownerP.subject : leadP.subject,
      reviewerSubject: index % 2 === 0 ? reviewerP.subject : ownerP.subject,
      dueDate: isoDay(offset),
      reason: "Demo seed",
    }).catch((error: unknown) => warn("assign", error));
    offset += 5;
  }

  // The record is baselined at IFC, so changes now go through review.
  await ctx.db.patch(projectId, {
    // Matches the "IFC issue (baseline)" milestone below.
    baselinedAt: now - 8 * 86_400_000,
    baselinedBy: leadP.subject,
    baselinedByLabel: leadP.name,
    baselineLabel: "IFC",
  });
  await seedMilestones(ctx, scope, leadP.subject, [
    ["client_review", "Concept design review", -85, true],
    ["stage_end", "Design development complete", -48, true],
    ["other", "Utility load letter", -20, false],
    ["ifc", "IFC issue (baseline)", -8, true],
    ["permit", "Building permit submission", 24, false],
    ["tender", "Mechanical tender issue", 58, false],
    ["client_review", "Client walkthrough", 100, false],
    ["substantial_completion", "Substantial completion", 165, false],
  ]);

  // A few change proposals so review queues have content.
  const equipment = await ctx.db
    .query("projectEquipment")
    .withIndex("by_project", (q) => q.eq("projectId", projectId))
    .take(60);
  const sources = await ctx.db
    .query("projectSources")
    .withIndex("by_project", (q) => q.eq("projectId", projectId))
    .take(10);
  const sourceId = sources[sources.length - 1]?._id;
  const pick = (tag: string) =>
    equipment.find((e) => e.equipmentTag === tag)?._id;
  const proposals: [string, string, number, string][] = [
    ["CRAH-B-03", "Cooling capacity", 115, "kW"],
    ["AHU-2", "Supply airflow", 5.1, "m³/s"],
    ["CHWP-2", "Motor power", 30, "kW"],
  ];
  for (const [index, [tag, field, value, unit]] of proposals.entries()) {
    const equipmentId = pick(tag);
    if (!equipmentId) continue;
    await owner(projectChanges.propose, {
      ...scope,
      equipmentId,
      kind: "specification",
      field,
      value,
      valueType: "number",
      unit,
      sourceId,
      reason: "Updated in the latest schedule revision.",
      idempotencyKey: `demo-${index}`,
    }).catch((error: unknown) => warn("propose", error));
  }

  const { projectId: clinic } = await owner<{ projectId: Id<"projects"> }>(
    projects.createProject,
    {
      firmId,
      name: "Harbour Clinic Power Upgrade",
      siteName: "12 Wharf Road",
      number: "NL-2057",
      segmentId: electrical,
    },
  );
  await seedMilestones(ctx, { firmId, projectId: clinic }, ownerP.subject, [
    ["client_review", "Survey findings review", -12, true],
    ["permit", "Electrical permit submission", 28, false],
    ["tender", "Tender issue", 55, false],
  ]);
  await owner(segments.setProjectMember, {
    firmId,
    projectId: clinic,
    subject: electricalP.subject,
    active: true,
  });

  // More synthetic projects so the Home org chart shows a believable firm:
  // three segments, a mix of on-track, at-risk and planning projects.
  const plumbing = await ctx.db.insert("segments", {
    firmId,
    name: "Plumbing & Fire Protection",
    createdBy: ownerP.subject,
    createdAt: now,
  });
  const extra: {
    name: string;
    site: string;
    number: string;
    segmentId: Id<"segments">;
    lead?: DemoPerson;
    milestones: MilestoneSeed[];
    work?: { title: string; owner: DemoPerson; due: number }[];
  }[] = [
    {
      name: "Riverside Lab HVAC Retrofit",
      site: "300 Riverside Drive",
      number: "NL-2063",
      segmentId: mechanical,
      lead: leadP,
      milestones: [
        ["stage_end", "Concept design complete", -30, true],
        ["client_review", "Client design review", 41, false],
        ["tender", "Mechanical tender issue", 90, false],
      ],
      work: [{ title: "Damper schedule update", owner: leadP, due: 3 }],
    },
    {
      name: "Kestrel Tower Chiller Replacement",
      site: "88 Kestrel Avenue",
      number: "NL-2071",
      segmentId: mechanical,
      milestones: [
        ["coordination_meeting", "Kickoff meeting", 13, false],
        ["stage_end", "Concept design complete", 70, false],
      ],
    },
    {
      name: "Northgate Depot EV Charging",
      site: "5 Northgate Industrial Park",
      number: "NL-2066",
      segmentId: electrical,
      milestones: [
        ["permit", "Utility service approval", -2, false],
        ["tender", "Electrical tender issue", 45, false],
      ],
      work: [{ title: "Revised load calculation", owner: ownerP, due: -1 }],
    },
    {
      name: "Maple Court Sprinkler Upgrade",
      site: "41 Maple Court",
      number: "NL-2059",
      segmentId: plumbing,
      milestones: [
        ["client_review", "Sprinkler layout review", -25, true],
        ["permit", "Fire marshal review", 17, false],
      ],
    },
    {
      name: "Union Station Washroom Renewal",
      site: "1 Union Square",
      number: "NL-2068",
      segmentId: plumbing,
      milestones: [
        ["stage_end", "Design development complete", -10, true],
        ["tender", "Tender issue", 55, false],
      ],
    },
  ];
  for (const row of extra) {
    const { projectId: id } = await owner<{ projectId: Id<"projects"> }>(
      projects.createProject,
      {
        firmId,
        name: row.name,
        siteName: row.site,
        number: row.number,
        segmentId: row.segmentId,
      },
    );
    const where = { firmId, projectId: id };
    await seedMilestones(ctx, where, ownerP.subject, row.milestones);
    if (row.lead)
      await owner(segments.setProjectMember, {
        ...where,
        subject: row.lead.subject,
        active: true,
      }).catch((error: unknown) => warn("member", error));
    for (const item of row.work ?? []) {
      const deliverableId = await owner<Id<"projectDeliverables">>(
        projectDelivery.createDeliverable,
        { ...where, title: item.title },
      );
      await owner(projectDelivery.assign, {
        ...where,
        deliverableId,
        ownerSubject: item.owner.subject,
        dueDate: isoDay(item.due),
        reason: "Demo seed",
      }).catch((error: unknown) => warn("assign", error));
    }
  }

  await seedAllocations(ctx, firmId, ownerP.subject, people, {
    mechanical,
    electrical,
    plumbing,
  });

  return { firmId, projectId };
}

/**
 * Synthetic capacity bookings for the Capacity view: a few extra team
 * members without demo logins, one person overbooked in each of Mechanical
 * and Electrical, and spare room in Plumbing & Fire Protection.
 */
async function seedAllocations(
  ctx: MutationCtx,
  firmId: Id<"firms">,
  createdBy: string,
  people: readonly DemoPerson[],
  seg: Record<"mechanical" | "electrical" | "plumbing", Id<"segments">>,
) {
  const now = Date.now();
  const team: [string, string, DemoPerson["role"], Id<"segments">][] = [
    ["demo-aaron", "Aaron Brooks", "engineer", seg.mechanical],
    ["demo-mei", "Mei Chen", "engineer", seg.mechanical],
    ["demo-tom", "Tom Reyes", "engineer", seg.mechanical],
    ["demo-ravi", "Ravi Patel", "engineer", seg.electrical],
    ["demo-lina", "Lina Park", "lead_engineer", seg.plumbing],
    ["demo-omar", "Omar Haddad", "engineer", seg.plumbing],
  ];
  for (const [subject, name, role, segmentId] of team)
    await ctx.db.insert("memberships", {
      firmId,
      subject,
      email: `${subject}@example.test`,
      name,
      role,
      segmentIds: [segmentId],
      status: "active",
      createdAt: now,
    });

  const byName = new Map<string, Id<"projects">>();
  for (const project of await ctx.db
    .query("projects")
    .withIndex("by_firm", (q) => q.eq("firmId", firmId))
    .take(50))
    byName.set(project.name.split(" ")[0], project._id);
  const subjectOf = (key: string) =>
    people.find((p) => p.key === key)?.subject ?? key;

  const monday = weekStart(isoDay(0));
  const day = (week: number, end = false) => {
    const d = new Date(`${monday}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + week * 7 + (end ? 4 : 0));
    return d.toISOString().slice(0, 10);
  };
  // [person, project (first word of its name), percent, first week, last week]
  const rows: [string, string, number, number, number][] = [
    ["leadEngineer", "DC-1", 60, 0, 9],
    ["leadEngineer", "Riverside", 40, 0, 4],
    ["engineer", "DC-1", 50, 0, 9],
    ["engineer", "Riverside", 40, 0, 9],
    ["engineer", "Harbour", 30, 2, 4],
    ["segmentLead", "DC-1", 20, 0, 9],
    ["segmentLead", "Kestrel", 20, 1, 9],
    ["demo-aaron", "DC-1", 80, 0, 9],
    ["demo-mei", "DC-1", 40, 0, 3],
    ["demo-mei", "Riverside", 30, 0, 9],
    ["demo-tom", "DC-1", 50, 0, 5],
    ["demo-tom", "Kestrel", 20, 2, 9],
    ["electrical", "Harbour", 60, 0, 9],
    ["electrical", "Northgate", 50, 0, 6],
    ["demo-ravi", "Northgate", 40, 0, 9],
    ["demo-ravi", "Harbour", 20, 3, 9],
    ["demo-lina", "Maple", 50, 0, 9],
    ["demo-omar", "Maple", 40, 0, 5],
  ];
  for (const [who, project, percent, from, to] of rows) {
    const projectId = byName.get(project);
    if (!projectId) {
      warn("allocation", `no project ${project}`);
      continue;
    }
    await ctx.db.insert("projectAllocations", {
      firmId,
      projectId,
      subject: subjectOf(who),
      percent,
      startDate: day(from),
      endDate: day(to, true),
      createdBy,
      createdAt: now,
    });
  }
}
