/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import { weekStart } from "../../convex/capacity";
import { seedDemo } from "../../convex/demoSeed";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

async function demo() {
  const t = convexTest(schema, modules);
  const { firmId } = await t.run((ctx) => seedDemo(ctx));
  const today = new Date().toISOString().slice(0, 10);
  const as = (subject: string) =>
    t.withIdentity({ subject }).query(api.capacity.overview, { firmId, today });
  return { t, firmId, as };
}

test("weeks start on Monday", () => {
  expect(weekStart("2026-12-30")).toBe("2026-12-28"); // a Wednesday
  expect(weekStart("2026-12-28")).toBe("2026-12-28");
  expect(weekStart("2027-01-03")).toBe("2026-12-28"); // a Sunday
});

test("capacity shows each role the right people", async () => {
  const { as } = await demo();

  const alex = await as("preview-owner");
  expect(alex.scope).toBe("company");
  expect(alex.weeks).toHaveLength(8);
  // Enterprise members are not in the grid; everyone else is.
  expect(alex.people.map((p) => p.name)).not.toContain("Alex Morgan");
  expect(alex.people.map((p) => p.name)).toEqual(
    expect.arrayContaining(["Dana Ruiz", "Lina Park", "Priya Shah"]),
  );
  expect(alex.unstaffed.map((p) => p.name)).toEqual([
    "Union Station Washroom Renewal",
  ]);

  // A Segment Lead sees the people in their own segment only.
  const jordan = await as("preview-admin");
  expect(jordan.scope).toBe("segments");
  expect(jordan.scopeLabel).toBe("Mechanical");
  const names = jordan.people.map((p) => p.name);
  expect(names).toContain("Sam Okafor");
  expect(names).not.toContain("Dana Ruiz");
  expect(names[0]).toBe("Jordan Lee"); // their own row first

  // Sam is booked over 100% while his Harbour Clinic work overlaps, and that
  // project is marked as borrowed from another segment.
  const sam = jordan.people.find((p) => p.name === "Sam Okafor")!;
  expect(Math.max(...sam.weeks)).toBe(120);
  expect(sam.projects.find((p) => p.name.startsWith("Harbour"))?.borrowed).toBe(
    true,
  );

  // Lead Engineers and Engineers see only their own load.
  for (const subject of ["preview-lead", "preview-reviewer"]) {
    const self = await as(subject);
    expect(self.scope).toBe("self");
    expect(self.people).toHaveLength(1);
    expect(self.people[0].isMe).toBe(true);
    expect(self.unstaffed).toEqual([]);
  }
});

test("capacity needs a firm member", async () => {
  const { t, firmId } = await demo();
  const today = "2026-12-30";
  await expect(
    t
      .withIdentity({ subject: "stranger" })
      .query(api.capacity.overview, { firmId, today }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    t.query(api.capacity.overview, { firmId, today }),
  ).rejects.toThrow("UNAUTHENTICATED");
});
