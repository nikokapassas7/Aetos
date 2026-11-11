/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { levelFor } from "../../convex/access";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

// Synthetic firm from the RBAC sheet: two segments, a project in each and one
// made before segments existed.
async function fixture() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const firmId = await ctx.db.insert("firms", {
      name: "Synthetic",
      ownerSubject: "owner",
      createdAt: 1,
    });
    const mech = await ctx.db.insert("segments", {
      firmId,
      name: "Mechanical",
      createdBy: "owner",
      createdAt: 1,
    });
    const elec = await ctx.db.insert("segments", {
      firmId,
      name: "Electrical",
      createdBy: "owner",
      createdAt: 1,
    });
    const members: Array<[string, string, Id<"segments">[]]> = [
      ["owner", "owner", []],
      ["ent", "admin", []],
      ["lead", "segment_lead", [mech]],
      ["le", "lead_engineer", [mech]],
      ["eng", "engineer", [mech]],
      ["eng2", "engineer", [elec]],
    ];
    for (const [subject, role, segmentIds] of members)
      await ctx.db.insert("memberships", {
        firmId,
        subject,
        email: `${subject}@example.test`,
        role: role as "engineer",
        segmentIds,
        status: "active",
        createdAt: 1,
      });
    const project = (name: string, segmentId?: Id<"segments">) =>
      ctx.db.insert("projects", {
        firmId,
        name,
        siteName: name,
        segmentId,
        createdBy: "someone-else",
        createdAt: 1,
      });
    return {
      firmId,
      mech,
      elec,
      p1: await project("Mech job", mech),
      p2: await project("Elec job", elec),
      p3: await project("Old job"),
    };
  });
  const as = (subject: string) => t.withIdentity({ subject });
  return {
    t,
    ...ids,
    owner: as("owner"),
    ent: as("ent"),
    lead: as("lead"),
    le: as("le"),
    eng: as("eng"),
    eng2: as("eng2"),
  };
}
type F = Awaited<ReturnType<typeof fixture>>;

const addEquipment = (
  client: F["eng"],
  firmId: Id<"firms">,
  projectId: Id<"projects">,
) =>
  client.mutation(api.projectRegister.create, {
    firmId,
    projectId,
    equipmentTag: "AHU-1",
    equipmentType: "AHU",
    room: "Roof",
  });
const readRegister = (
  client: F["eng"],
  firmId: Id<"firms">,
  projectId: Id<"projects">,
) => client.query(api.projectRegister.list, { firmId, projectId });

test("the access matrix from the sheet", () => {
  // role, on project, in segment, project has a segment
  expect(levelFor("admin", false, false, true)).toBe("view");
  expect(levelFor("admin", true, false, true)).toBe("edit");
  expect(levelFor("segment_lead", false, true, true)).toBe("edit");
  expect(levelFor("segment_lead", false, false, true)).toBe("view");
  expect(levelFor("segment_lead", false, false, false)).toBe("edit");
  expect(levelFor("lead_engineer", false, true, true)).toBe("view");
  expect(levelFor("lead_engineer", true, true, true)).toBe("edit");
  expect(levelFor("lead_engineer", false, false, true)).toBe("none");
  expect(levelFor("engineer", false, true, true)).toBe("view");
  expect(levelFor("engineer", true, false, true)).toBe("edit");
  expect(levelFor("engineer", false, false, true)).toBe("none");
  expect(levelFor("engineer", false, false, false)).toBe("none");
});

test("Enterprise reads every project and edits only those they are on", async () => {
  const f = await fixture();
  for (const projectId of [f.p1, f.p2, f.p3])
    await expect(readRegister(f.ent, f.firmId, projectId)).resolves.toEqual(
      expect.any(Array),
    );
  await expect(addEquipment(f.ent, f.firmId, f.p1)).rejects.toThrow(
    "FORBIDDEN_READ_ONLY",
  );
  await f.ent.mutation(api.segments.setProjectMember, {
    firmId: f.firmId,
    projectId: f.p1,
    subject: "ent",
    active: true,
  });
  await addEquipment(f.ent, f.firmId, f.p1);
});

test("a Segment Lead edits their segment, reads the rest, and staffs projects", async () => {
  const f = await fixture();
  await addEquipment(f.lead, f.firmId, f.p1);
  await addEquipment(f.lead, f.firmId, f.p3);
  await readRegister(f.lead, f.firmId, f.p2);
  await expect(addEquipment(f.lead, f.firmId, f.p2)).rejects.toThrow(
    "FORBIDDEN_READ_ONLY",
  );
  await expect(
    f.lead.mutation(api.segments.setProjectMember, {
      firmId: f.firmId,
      projectId: f.p2,
      subject: "eng2",
      active: true,
    }),
  ).rejects.toThrow("FORBIDDEN");

  // Engineers read their segment; once on a project they edit it.
  await readRegister(f.eng, f.firmId, f.p1);
  await expect(addEquipment(f.eng, f.firmId, f.p1)).rejects.toThrow(
    "FORBIDDEN_READ_ONLY",
  );
  await f.lead.mutation(api.segments.setProjectMember, {
    firmId: f.firmId,
    projectId: f.p1,
    subject: "eng",
    active: true,
  });
  await addEquipment(f.eng, f.firmId, f.p1);
  const people = await f.lead.query(api.segments.projectPeople, {
    firmId: f.firmId,
    projectId: f.p1,
  });
  expect(people.canAssign).toBe(true);
  expect(people.people).toEqual([
    expect.objectContaining({ subject: "eng", assigned: true }),
  ]);
  expect(people.candidates[0]).toMatchObject({ inSegment: true });

  // Taking someone off is recorded and ends their edit rights.
  await f.lead.mutation(api.segments.setProjectMember, {
    firmId: f.firmId,
    projectId: f.p1,
    subject: "eng",
    active: false,
  });
  await expect(addEquipment(f.eng, f.firmId, f.p1)).rejects.toThrow(
    "FORBIDDEN_READ_ONLY",
  );
  const rows = await f.t.run((ctx) => ctx.db.query("projectMembers").collect());
  expect(rows[0]).toMatchObject({ active: false, removedBy: "lead" });
});

test("Lead Engineers and Engineers see only their segment; only leads start projects", async () => {
  const f = await fixture();
  await readRegister(f.le, f.firmId, f.p1);
  await expect(addEquipment(f.le, f.firmId, f.p1)).rejects.toThrow(
    "FORBIDDEN_READ_ONLY",
  );
  for (const client of [f.le, f.eng]) {
    await expect(readRegister(client, f.firmId, f.p2)).rejects.toThrow(
      "FORBIDDEN",
    );
    await expect(readRegister(client, f.firmId, f.p3)).rejects.toThrow(
      "FORBIDDEN",
    );
  }
  await expect(
    f.eng.mutation(api.segments.setProjectMember, {
      firmId: f.firmId,
      projectId: f.p1,
      subject: "eng",
      active: true,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.eng.mutation(api.preparation.createProject, {
      firmId: f.firmId,
      name: "New",
      siteName: "Site",
      segmentId: f.mech,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.le.mutation(api.preparation.createProject, {
      firmId: f.firmId,
      name: "New",
      siteName: "Site",
      segmentId: f.elec,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.le.mutation(api.preparation.createProject, {
      firmId: f.firmId,
      name: "New",
      siteName: "Site",
    }),
  ).rejects.toThrow("SEGMENT_REQUIRED");
  const { projectId } = await f.le.mutation(api.preparation.createProject, {
    firmId: f.firmId,
    name: "New",
    siteName: "Site",
    segmentId: f.mech,
  });
  await addEquipment(f.le, f.firmId, projectId);

  // A read-only member cannot start a visit to get onto a project.
  await expect(
    f.eng.mutation(api.preparation.createVisit, {
      firmId: f.firmId,
      projectId: f.p1,
      title: "Walkdown",
    }),
  ).rejects.toThrow("FORBIDDEN_READ_ONLY");

  const home = await f.eng.query(api.workspace.overview, {
    firmId: f.firmId,
    today: "2026-11-11",
  });
  expect(home.projects.map((p) => [p.name, p.segment, p.canEdit])).toEqual(
    expect.arrayContaining([
      ["Mech job", "Mechanical", false],
      ["New", "Mechanical", false],
    ]),
  );
  expect(home.projects).toHaveLength(2);
});

test("Enterprise manages segments and people's roles; only the owner names Enterprise", async () => {
  const f = await fixture();
  await expect(
    f.lead.mutation(api.segments.create, { firmId: f.firmId, name: "Fire" }),
  ).rejects.toThrow("FORBIDDEN");
  const fire = await f.ent.mutation(api.segments.create, {
    firmId: f.firmId,
    name: " Fire  protection ",
  });
  await expect(
    f.ent.mutation(api.segments.create, {
      firmId: f.firmId,
      name: "fire protection",
    }),
  ).rejects.toThrow("SEGMENT_NAME_TAKEN");
  const members = await f.ent.query(api.firms.listMembers, {
    firmId: f.firmId,
  });
  const eng2 = members.members.find((m) => m.subject === "eng2")!;
  await f.ent.mutation(api.firms.updateMember, {
    firmId: f.firmId,
    membershipId: eng2._id,
    role: "segment_lead",
    segmentIds: [f.elec, fire],
  });
  await addEquipment(f.eng2, f.firmId, f.p2);
  await expect(
    f.ent.mutation(api.firms.updateMember, {
      firmId: f.firmId,
      membershipId: eng2._id,
      role: "admin",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.lead.mutation(api.firms.updateMember, {
      firmId: f.firmId,
      membershipId: eng2._id,
      segmentIds: [],
    }),
  ).rejects.toThrow("FORBIDDEN");

  // Segments: a Segment Lead files an old project into their own segment.
  await expect(
    f.lead.mutation(api.segments.setProjectSegment, {
      firmId: f.firmId,
      projectId: f.p3,
      segmentId: f.elec,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await f.lead.mutation(api.segments.setProjectSegment, {
    firmId: f.firmId,
    projectId: f.p3,
    segmentId: f.mech,
  });
  await readRegister(f.eng, f.firmId, f.p3);
  await f.ent.mutation(api.segments.setProjectSegment, {
    firmId: f.firmId,
    projectId: f.p3,
    segmentId: fire,
  });
  await expect(readRegister(f.eng, f.firmId, f.p3)).rejects.toThrow(
    "FORBIDDEN",
  );
  const list = await f.eng.query(api.segments.list, { firmId: f.firmId });
  expect(list.canManage).toBe(false);
  expect(list.segments.map((s) => s.name)).toEqual([
    "Electrical",
    "Fire protection",
    "Mechanical",
  ]);
});

test("only Enterprise or the Segment Lead over a project names its reviewers", async () => {
  const f = await fixture();
  await expect(
    f.le.mutation(api.projectChanges.setReviewer, {
      firmId: f.firmId,
      projectId: f.p1,
      subject: "le",
      active: true,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.lead.mutation(api.projectChanges.setReviewer, {
      firmId: f.firmId,
      projectId: f.p2,
      subject: "lead",
      active: true,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await f.lead.mutation(api.projectChanges.setReviewer, {
    firmId: f.firmId,
    projectId: f.p1,
    subject: "le",
    active: true,
  });
  // A named reviewer is on the project, so can edit it.
  await addEquipment(f.le, f.firmId, f.p1);
});
