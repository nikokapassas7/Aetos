/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import { fixture, scope } from "./project-fixture";

test("project leaders edit details; engineers can read them", async () => {
  const f = await fixture();
  await f.admin.mutation(api.projectDetails.update, {
    ...scope(f),
    number: "P-2041",
    description: "Synthetic fit-out of two floors.",
    status: "on_hold",
    customMilestoneTypes: ["Fire review", "fire review", " Utility sign-off "],
  });
  const asEngineer = await f.engineer.query(api.projectDetails.get, scope(f));
  expect(asEngineer).toMatchObject({
    number: "P-2041",
    description: "Synthetic fit-out of two floors.",
    status: "on_hold",
    customMilestoneTypes: ["Fire review", "Utility sign-off"],
    canManage: false,
    bannerUrl: null,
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
      description: "x".repeat(501),
    }),
  ).rejects.toThrow("INVALID_DETAILS");
  await expect(
    f.foreign.query(api.projectDetails.get, scope(f)),
  ).rejects.toThrow("FORBIDDEN");
});

test("a banner must be an allowed image type and is removable", async () => {
  const f = await fixture();
  const image = await f.t.run((ctx) =>
    ctx.storage.store(new Blob(["png"], { type: "image/png" })),
  );
  await expect(
    f.engineer.mutation(api.projectDetails.setBanner, {
      ...scope(f),
      storageId: image,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await f.admin.mutation(api.projectDetails.setBanner, {
    ...scope(f),
    storageId: image,
  });
  const shown = await f.engineer.query(api.projectDetails.get, scope(f));
  expect(shown.bannerUrl).toBeTruthy();
  await f.admin.mutation(api.projectDetails.removeBanner, scope(f));
  const cleared = await f.engineer.query(api.projectDetails.get, scope(f));
  expect(cleared.bannerUrl).toBeNull();
});

test("a new project can start with a number, description and milestone types", async () => {
  const f = await fixture();
  const { projectId } = await f.engineer.mutation(
    api.preparation.createProject,
    {
      firmId: f.firmId,
      name: "Harbour Clinic HVAC",
      siteName: "12 Wharf Rd",
      number: "P-3010",
      description: "Synthetic HVAC replacement.",
      customMilestoneTypes: ["Fire review"],
    },
  );
  const details = await f.engineer.query(api.projectDetails.get, {
    firmId: f.firmId,
    projectId,
  });
  expect(details).toMatchObject({
    number: "P-3010",
    customMilestoneTypes: ["Fire review"],
  });
  await expect(
    f.engineer.mutation(api.preparation.createProject, {
      firmId: f.firmId,
      name: "Bad",
      siteName: "Site",
      number: "n".repeat(41),
    }),
  ).rejects.toThrow("INVALID_PROJECT_DETAILS");
});
