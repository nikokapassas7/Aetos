import type { TestConvex } from "convex-test";
import { anyApi } from "convex/server";
import type schema from "../../convex/schema";

/** Synthetic people for the preview. Nothing here is real data. */
export const PEOPLE = [
  {
    subject: "preview-owner",
    email: "owner@example.test",
    name: "Alex Morgan",
    role: "owner",
  },
  {
    subject: "preview-lead",
    email: "lead@example.test",
    name: "Priya Shah",
    role: "engineer",
  },
  {
    subject: "preview-reviewer",
    email: "reviewer@example.test",
    name: "Sam Okafor",
    role: "engineer",
  },
  {
    subject: "preview-admin",
    email: "admin@example.test",
    name: "Jordan Lee",
    role: "admin",
  },
] as const;

const api = anyApi;
const today = () => new Date().toISOString().slice(0, 10);
const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

export async function seedPreview(t: TestConvex<typeof schema>) {
  const firmId = await t.run(async (ctx) => {
    const firmId = await ctx.db.insert("firms", {
      name: "Northline Engineering (synthetic)",
      ownerSubject: "preview-owner",
      createdAt: Date.now(),
    });
    for (const person of PEOPLE)
      await ctx.db.insert("memberships", {
        firmId,
        subject: person.subject,
        email: person.email,
        name: person.name,
        role: person.role,
        status: "active",
        createdAt: Date.now(),
      });
    return firmId;
  });
  const owner = t.withIdentity({
    subject: "preview-owner",
    name: "Alex Morgan",
    email: "owner@example.test",
  });
  const lead = t.withIdentity({
    subject: "preview-lead",
    name: "Priya Shah",
    email: "lead@example.test",
  });

  const seeded = await t.mutation(anyApi.lookupSeed.seedSyntheticProject, {
    firmId,
  });
  const projectId = seeded.projectId;
  const scope = { firmId, projectId };
  await owner.mutation(api.projectDetails.update, {
    ...scope,
    name: "DC-1 Data Centre Fit-out",
    number: "NL-2041",
    description: "Synthetic two-hall data centre fit-out used for the preview.",
  });
  // Priya leads the project day to day.
  await t.run(async (ctx) => {
    await ctx.db.patch(projectId, { createdBy: "preview-lead" });
  });
  for (const subject of ["preview-reviewer", "preview-owner"])
    await owner.mutation(api.projectChanges.setReviewer, {
      ...scope,
      subject,
      active: true,
    });
  await owner.mutation(api.projectDelivery.instantiate, {
    ...scope,
    templateRef: "starter:mechanical",
  });
  const matrix = await owner.query(api.projectDelivery.matrix, {
    ...scope,
    today: today(),
  });
  const deliverables = (matrix?.stages ?? []).flatMap(
    (stage: { deliverables?: { _id: string }[] }) => stage.deliverables ?? [],
  );
  let offset = -6;
  for (const [index, deliverable] of deliverables.slice(0, 6).entries()) {
    await owner
      .mutation(api.projectDelivery.assign, {
        ...scope,
        deliverableId: (deliverable as { _id: string })._id,
        ownerSubject: index % 2 === 0 ? "preview-owner" : "preview-lead",
        reviewerSubject: index % 2 === 0 ? "preview-reviewer" : "preview-owner",
        dueDate: inDays(offset),
        reason: "Preview seed",
      })
      .catch((error: unknown) =>
        process.stderr.write(
          "seed: assign " + String(error).slice(0, 300) + "\n",
        ),
      );
    offset += 5;
  }
  // A few change proposals so review queues have content.
  const items = await t.run(async (ctx) => {
    const equipment = await ctx.db
      .query("projectEquipment")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .take(60);
    const sources = await ctx.db
      .query("projectSources")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .take(10);
    return {
      equipment: equipment.map((e) => ({ id: e._id, tag: e.equipmentTag })),
      source: sources[sources.length - 1]?._id,
    };
  });
  const pick = (tag: string) => items.equipment.find((e) => e.tag === tag)?.id;
  const proposals: [
    string,
    string,
    string | number,
    "number" | "text",
    string?,
  ][] = [
    ["CRAH-B-03", "Cooling capacity", 115, "number", "kW"],
    ["AHU-2", "Supply airflow", 5.1, "number", "m³/s"],
    ["CHWP-2", "Motor power", 30, "number", "kW"],
  ];
  for (const [
    index,
    [tag, field, value, valueType, unit],
  ] of proposals.entries()) {
    const equipmentId = pick(tag);
    if (!equipmentId) continue;
    await owner
      .mutation(api.projectChanges.propose, {
        ...scope,
        equipmentId,
        kind: "specification",
        field,
        value,
        valueType,
        unit,
        sourceId: items.source,
        reason: "Updated in the latest schedule revision.",
        idempotencyKey: `preview-${index}`,
      })
      .catch((error: unknown) =>
        process.stderr.write(
          "seed: propose " + String(error).slice(0, 300) + "\n",
        ),
      );
  }

  const { visitId } = await lead.mutation(api.preparation.createVisit, {
    firmId,
    projectId,
    title: "Hall B condition survey",
  });
  await owner
    .mutation(api.projectMilestones.setVisitDate, {
      ...scope,
      visitId,
      plannedDate: inDays(9),
    })
    .catch((error: unknown) =>
      process.stderr.write(
        "seed: visit date " + String(error).slice(0, 300) + "\n",
      ),
    );

  await owner.mutation(api.preparation.createProject, {
    firmId,
    name: "Harbour Clinic HVAC Upgrade",
    siteName: "12 Wharf Road",
    number: "NL-2057",
  });
  return PEOPLE.map(({ subject, email, name, role }) => ({
    subject,
    email,
    name,
    role,
  }));
}
