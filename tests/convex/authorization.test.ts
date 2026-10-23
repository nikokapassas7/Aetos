/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import schema from "../../convex/schema";
import { requireFirmMembership, requireFirmRole } from "../../convex/access";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

async function createFixture() {
  const t = convexTest(schema, modules);
  const firms = await t.run(async (ctx) => {
    const firmA = await ctx.db.insert("firms", {
      name: "Synthetic Firm A",
      ownerSubject: "owner-a",
      createdAt: 1,
    });
    const firmB = await ctx.db.insert("firms", {
      name: "Synthetic Firm B",
      ownerSubject: "owner-b",
      createdAt: 1,
    });
    await ctx.db.insert("memberships", {
      firmId: firmA,
      subject: "engineer-a",
      role: "engineer",
      status: "active",
      createdAt: 1,
    });
    return { firmA, firmB };
  });

  return { t, ...firms };
}

test("rejects a signed-out caller", async () => {
  const { t, firmA } = await createFixture();

  await expect(
    t.run((ctx) => requireFirmMembership(ctx, firmA)),
  ).rejects.toThrow("UNAUTHENTICATED");
});

test("rejects an identity without a firm membership", async () => {
  const { t, firmA } = await createFixture();

  await expect(
    t
      .withIdentity({ subject: "unknown-user" })
      .run((ctx) => requireFirmMembership(ctx, firmA)),
  ).rejects.toThrow("FORBIDDEN");
});

test("rejects an inactive membership and prevents cross-firm access", async () => {
  const { t, firmA, firmB } = await createFixture();
  await t.run(async (ctx) => {
    await ctx.db.insert("memberships", {
      firmId: firmB,
      subject: "engineer-a",
      role: "engineer",
      status: "inactive",
      createdAt: 1,
    });
  });
  const asEngineer = t.withIdentity({ subject: "engineer-a" });

  await expect(
    asEngineer.run((ctx) => requireFirmMembership(ctx, firmB)),
  ).rejects.toThrow("FORBIDDEN");

  const access = await asEngineer.run((ctx) =>
    requireFirmMembership(ctx, firmA),
  );
  expect(access.identity.subject).toBe("engineer-a");
  expect(access.membership.firmId).toBe(firmA);
  expect(access.membership.role).toBe("engineer");
});

test("enforces a role allowlist using the stored membership", async () => {
  const { t, firmA } = await createFixture();
  const asEngineer = t.withIdentity({ subject: "engineer-a" });

  await expect(
    asEngineer.run((ctx) => requireFirmRole(ctx, firmA, ["owner", "admin"])),
  ).rejects.toThrow("FORBIDDEN");

  const access = await asEngineer.run((ctx) =>
    requireFirmRole(ctx, firmA, ["engineer"]),
  );
  expect(access.membership.role).toBe("engineer");
});
