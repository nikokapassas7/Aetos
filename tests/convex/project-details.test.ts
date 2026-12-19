/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import { fixture, scope } from "./project-fixture";

test("project leaders edit details; engineers can read them", async () => {
  const f = await fixture();
  await f.admin.mutation(api.projectDetails.update, {
    ...scope(f),
    number: "P-2041",
    status: "on_hold",
  });
  const asEngineer = await f.engineer.query(api.projectDetails.get, scope(f));
  expect(asEngineer).toMatchObject({
    number: "P-2041",
    status: "on_hold",
    canManage: false,
  });
  await expect(
    f.engineer.mutation(api.projectDetails.update, {
      ...scope(f),
      number: "X",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    f.admin.mutation(api.projectDetails.update, {
      ...scope(f),
      number: "x".repeat(41),
    }),
  ).rejects.toThrow("INVALID_DETAILS");
  await expect(
    f.foreign.query(api.projectDetails.get, scope(f)),
  ).rejects.toThrow("FORBIDDEN");
});

test("only an approver baselines the record, and lifting it allows direct edits again", async () => {
  const f = await fixture({ baselined: false });
  expect(
    (await f.engineer.query(api.projectDetails.get, scope(f))).baseline,
  ).toBeNull();
  await expect(
    f.engineer.mutation(api.projectDetails.setBaseline, {
      ...scope(f),
      locked: true,
      label: "IFC",
    }),
  ).rejects.toThrow("FORBIDDEN");
  await f.checker.mutation(api.projectDetails.setBaseline, {
    ...scope(f),
    locked: true,
    label: "IFC",
  });
  expect(
    (await f.engineer.query(api.projectDetails.get, scope(f))).baseline,
  ).toMatchObject({ label: "IFC", byLabel: "Synthetic Checker" });
  await f.checker.mutation(api.projectDetails.setBaseline, {
    ...scope(f),
    locked: false,
  });
  expect(
    (await f.engineer.query(api.projectDetails.get, scope(f))).baseline,
  ).toBeNull();
});

test("a new project can start with a number", async () => {
  const f = await fixture();
  const { projectId } = await f.owner.mutation(api.projects.createProject, {
    firmId: f.firmId,
    name: "Harbour Clinic HVAC",
    siteName: "12 Wharf Rd",
    number: "P-3010",
  });
  const details = await f.owner.query(api.projectDetails.get, {
    firmId: f.firmId,
    projectId,
  });
  expect(details).toMatchObject({ number: "P-3010", baseline: null });
  await expect(
    f.owner.mutation(api.projects.createProject, {
      firmId: f.firmId,
      name: "Bad",
      siteName: "Site",
      number: "n".repeat(41),
    }),
  ).rejects.toThrow("INVALID_PROJECT_DETAILS");
});
