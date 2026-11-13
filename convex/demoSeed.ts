/**
 * Synthetic demo company used by the local preview and the hosted demo.
 * Nothing here is real data.
 *
 * The seed runs inside one mutation context. Where it needs a person to
 * perform an action (so the normal access rules and change logs apply) it
 * calls the public function's handler with that person's identity.
 */
import type { UserIdentity } from "convex/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { seedSyntheticProject } from "./lookupSeed";
import * as preparation from "./preparation";
import * as projectChanges from "./projectChanges";
import * as projectDelivery from "./projectDelivery";
import * as projectDetails from "./projectDetails";
import * as projectMilestones from "./projectMilestones";
import * as segments from "./segments";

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
 * proposals and a planned visit. Expects an empty database.
 */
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
  const lead = as(ctx, leadP);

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

  // The project sits in Mechanical; the Enterprise user is on it.
  await ctx.db.patch(projectId, { segmentId: mechanical });
  await ctx.db.insert("projectMembers", {
    firmId,
    projectId,
    subject: ownerP.subject,
    active: true,
    addedBy: ownerP.subject,
    addedAt: now,
  });
  await owner(projectDetails.update, {
    ...scope,
    name: "DC-1 Data Centre Fit-out",
    number: "NL-2041",
    description: "Synthetic two-hall data centre fit-out used for the demo.",
  });
  // The Lead Engineer leads the project day to day.
  await ctx.db.patch(projectId, { createdBy: leadP.subject });

  for (const subject of [reviewerP.subject, ownerP.subject])
    await owner(projectChanges.setReviewer, {
      ...scope,
      subject,
      active: true,
    });

  await owner(projectDelivery.instantiate, {
    ...scope,
    templateRef: "starter:mechanical",
  });
  const matrix = await owner<{
    stages?: { deliverables?: { _id: Id<"projectDeliverables"> }[] }[];
  } | null>(projectDelivery.matrix, { ...scope, today: isoDay(0) });
  const deliverables = (matrix?.stages ?? []).flatMap(
    (stage) => stage.deliverables ?? [],
  );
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

  const { visitId } = await lead<{ visitId: Id<"siteVisits"> }>(
    preparation.createVisit,
    { firmId, projectId, title: "Hall B condition survey" },
  );
  await owner(projectMilestones.setVisitDate, {
    ...scope,
    visitId,
    plannedDate: isoDay(9),
  }).catch((error: unknown) => warn("visit date", error));

  const { projectId: clinic } = await owner<{ projectId: Id<"projects"> }>(
    preparation.createProject,
    {
      firmId,
      name: "Harbour Clinic Power Upgrade",
      siteName: "12 Wharf Road",
      number: "NL-2057",
      segmentId: electrical,
    },
  );
  await owner(segments.setProjectMember, {
    firmId,
    projectId: clinic,
    subject: electricalP.subject,
    active: true,
  });

  return { firmId, projectId };
}
