/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

async function fixture() {
  const t = convexTest(schema, modules);
  const { firmId, otherFirmId } = await t.run(async (ctx) => {
    const firmId = await ctx.db.insert("firms", {
      name: "Synthetic Engineering",
      ownerSubject: "owner",
      createdAt: 1,
    });
    await ctx.db.insert("memberships", {
      firmId,
      subject: "owner",
      role: "owner",
      status: "active",
      createdAt: 1,
    });
    for (const [subject, role] of [
      // Engineers and Designers cannot start projects (2026-11-11), so the
      // people starting projects here are Lead Engineers.
      ["engineer", "lead_engineer"],
      ["other", "lead_engineer"],
      ["admin", "admin"],
    ] as const) {
      await ctx.db.insert("memberships", {
        firmId,
        subject,
        role,
        status: "active",
        createdAt: 1,
      });
    }
    const otherFirmId = await ctx.db.insert("firms", {
      name: "Other Synthetic Firm",
      ownerSubject: "other-owner",
      createdAt: 1,
    });
    await ctx.db.insert("memberships", {
      firmId: otherFirmId,
      subject: "engineer",
      role: "engineer",
      status: "active",
      createdAt: 1,
    });
    return { firmId, otherFirmId };
  });
  return {
    t,
    firmId,
    otherFirmId,
    engineer: t.withIdentity({ subject: "engineer" }),
    other: t.withIdentity({ subject: "other" }),
    admin: t.withIdentity({ subject: "admin" }),
    owner: t.withIdentity({ subject: "owner" }),
  };
}

test("engineer creates a project and visit and sees its preparation state", async () => {
  const { engineer, firmId } = await fixture();
  const { projectId } = await engineer.mutation(api.preparation.createProject, {
    firmId,
    name: "North Tower",
    siteName: "North Tower",
  });
  const { visitId } = await engineer.mutation(api.preparation.createVisit, {
    firmId,
    projectId,
    title: "Initial equipment survey",
  });
  const detail = await engineer.query(api.preparation.getVisit, {
    firmId,
    visitId,
  });
  expect(detail).toMatchObject({
    title: "Initial equipment survey",
    leadSubject: "engineer",
    equipmentListState: "awaiting_import",
    equipment: [],
  });
});

test("an engineer can create and see a project before creating any visit", async () => {
  const { engineer, firmId } = await fixture();
  const { projectId } = await engineer.mutation(api.preparation.createProject, {
    firmId,
    name: "Design only project",
    siteName: "Synthetic site",
  });
  await expect(
    engineer.query(api.preparation.listProjects, { firmId }),
  ).resolves.toMatchObject([
    expect.objectContaining({ _id: projectId, visits: [] }),
  ]);
});

test("does not leave a project behind when its first visit details are invalid", async () => {
  const { engineer, firmId } = await fixture();
  await expect(
    engineer.mutation(api.preparation.createProjectWithVisit, {
      firmId,
      name: "North Tower",
      siteName: "North Tower",
      title: "   ",
    }),
  ).rejects.toThrow("INVALID_VISIT_TITLE");
  await expect(
    engineer.query(api.preparation.listProjects, { firmId }),
  ).resolves.toEqual([]);
});

test("keeps project records within firm and assigned engineer boundaries", async () => {
  const { engineer, other, admin, firmId, otherFirmId } = await fixture();
  const { projectId } = await engineer.mutation(api.preparation.createProject, {
    firmId,
    name: "North Tower",
    siteName: "North Tower",
  });
  const { visitId } = await engineer.mutation(api.preparation.createVisit, {
    firmId,
    projectId,
    title: "Survey",
  });
  await expect(
    other.query(api.preparation.getVisit, { firmId, visitId }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    admin.query(api.preparation.listProjects, { firmId }),
  ).resolves.toHaveLength(1);
  await expect(
    engineer.query(api.preparation.getVisit, { firmId: otherFirmId, visitId }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    engineer.mutation(api.preparation.createVisit, {
      firmId: otherFirmId,
      projectId,
      title: "Wrong firm",
    }),
  ).rejects.toThrow("PROJECT_NOT_FOUND");
});

test("administrator can create and manage engineer workflows across their firm", async () => {
  const { engineer, admin, firmId } = await fixture();
  const { projectId, visitId } = await admin.mutation(
    api.preparation.createProjectWithVisit,
    {
      firmId,
      name: "Admin test project",
      siteName: "Admin test site",
      title: "Admin-led preparation",
    },
  );
  const created = await admin.query(api.preparation.getVisit, {
    firmId,
    visitId,
  });
  expect(created).toMatchObject({
    leadSubject: "admin",
    title: "Admin-led preparation",
  });

  const { projectId: engineerProject } = await engineer.mutation(
    api.preparation.createProject,
    { firmId, name: "Engineer project", siteName: "Engineer site" },
  );
  const { visitId: engineerVisit } = await engineer.mutation(
    api.preparation.createVisit,
    { firmId, projectId: engineerProject, title: "Engineer visit" },
  );
  await expect(
    admin.query(api.preparation.getVisit, { firmId, visitId: engineerVisit }),
  ).resolves.toMatchObject({ leadSubject: "engineer" });
  // Enterprise reads every project but edits only projects they are on.
  await expect(
    admin.mutation(api.preparation.importEquipmentCsv, {
      firmId,
      visitId: engineerVisit,
      csv: "Tag,Location\nAHU-1,Roof",
      tagColumn: "Tag",
      locationColumn: "Location",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await engineer.mutation(api.preparation.importEquipmentCsv, {
    firmId,
    visitId: engineerVisit,
    csv: "Tag,Location\nAHU-1,Roof",
    tagColumn: "Tag",
    locationColumn: "Location",
  });
  await expect(
    engineer.query(api.preparation.getVisit, {
      firmId,
      visitId: engineerVisit,
    }),
  ).resolves.toMatchObject({
    equipment: [expect.objectContaining({ equipmentTag: "AHU-1" })],
  });
  await expect(
    admin.query(api.preparation.listProjects, { firmId }),
  ).resolves.toHaveLength(2);
  await expect(
    engineer.query(api.preparation.getVisit, { firmId, visitId }),
  ).rejects.toThrow("FORBIDDEN");
  expect(projectId).toBeDefined();
});

test("firm owner can use preparation features from the same development account", async () => {
  const { owner, firmId } = await fixture();
  const { visitId } = await owner.mutation(
    api.preparation.createProjectWithVisit,
    {
      firmId,
      name: "Owner development test",
      siteName: "Synthetic site",
      title: "Test preparation",
    },
  );
  await expect(
    owner.query(api.preparation.getVisit, { firmId, visitId }),
  ).resolves.toMatchObject({ leadSubject: "owner" });
});

test("imports flexible CSV columns, keeps original values, and refuses partial or duplicate rows", async () => {
  const { engineer, firmId } = await fixture();
  const { projectId } = await engineer.mutation(api.preparation.createProject, {
    firmId,
    name: "North Tower",
    siteName: "North Tower",
  });
  const { visitId } = await engineer.mutation(api.preparation.createVisit, {
    firmId,
    projectId,
    title: "Survey",
  });
  const csv =
    "Tag,Location,Extra Field\nAHU-1,Roof,kept value\nAHU-1,Mech room,same tag elsewhere\nAHU-2,Level 2,also kept";
  const preview = await engineer.query(api.preparation.previewEquipmentCsv, {
    firmId,
    visitId,
    csv,
    tagColumn: "Tag",
    locationColumn: "Location",
  });
  expect(preview).toMatchObject({ valid: true, rowCount: 3, errors: [] });
  await engineer.mutation(api.preparation.importEquipmentCsv, {
    firmId,
    visitId,
    csv,
    tagColumn: "Tag",
    locationColumn: "Location",
  });
  const detail = await engineer.query(api.preparation.getVisit, {
    firmId,
    visitId,
  });
  expect(detail.equipmentListState).toBe("imported");
  expect(detail.equipment).toHaveLength(3);
  expect(detail.equipment[0]?.sourceValues).toEqual([
    "AHU-1",
    "Roof",
    "kept value",
  ]);

  const invalid = "Tag,Location\nAHU-1,Roof\n,Level 3";
  const invalidPreview = await engineer.query(
    api.preparation.previewEquipmentCsv,
    {
      firmId,
      visitId,
      csv: invalid,
      tagColumn: "Tag",
      locationColumn: "Location",
    },
  );
  expect(invalidPreview.valid).toBe(false);
  expect(invalidPreview.errors.length).toBeGreaterThan(0);
  await expect(
    engineer.mutation(api.preparation.importEquipmentCsv, {
      firmId,
      visitId,
      csv: invalid,
      tagColumn: "Tag",
      locationColumn: "Location",
    }),
  ).rejects.toThrow("CSV_VALIDATION_FAILED");
  const after = await engineer.query(api.preparation.getVisit, {
    firmId,
    visitId,
  });
  expect(after.equipment).toHaveLength(3);

  const duplicate = "Tag,Location\nAHU-1,Roof\nAHU-1,Roof";
  const duplicatePreview = await engineer.query(
    api.preparation.previewEquipmentCsv,
    {
      firmId,
      visitId,
      csv: duplicate,
      tagColumn: "Tag",
      locationColumn: "Location",
    },
  );
  expect(duplicatePreview.valid).toBe(false);
  await expect(
    engineer.mutation(api.preparation.importEquipmentCsv, {
      firmId,
      visitId,
      csv: duplicate,
      tagColumn: "Tag",
      locationColumn: "Location",
    }),
  ).rejects.toThrow("CSV_VALIDATION_FAILED");
});

test("rejects cross-firm project identifiers and header-only imports", async () => {
  const { engineer, other, firmId } = await fixture();
  const { projectId } = await engineer.mutation(api.preparation.createProject, {
    firmId,
    name: "North Tower",
    siteName: "North Tower",
  });
  const { visitId } = await engineer.mutation(api.preparation.createVisit, {
    firmId,
    projectId,
    title: "Survey",
  });
  await expect(
    other.query(api.preparation.previewEquipmentCsv, {
      firmId,
      visitId,
      csv: "Tag\n",
      tagColumn: "Tag",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    engineer.mutation(api.preparation.importEquipmentCsv, {
      firmId,
      visitId,
      csv: "Tag\n",
      tagColumn: "Tag",
    }),
  ).rejects.toThrow("CSV_VALIDATION_FAILED");
});
