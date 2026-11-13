import type { TestConvex } from "convex-test";
import type schema from "../../convex/schema";
import { DEMO_PEOPLE, seedDemo } from "../../convex/demoSeed";

/** Synthetic people for the preview. Nothing here is real data. */
export const PEOPLE = DEMO_PEOPLE.map(({ subject, email, name, role }) => ({
  subject,
  email,
  name,
  role,
}));

/** Same synthetic company as the hosted demo (convex/demoSeed.ts). */
export async function seedPreview(t: TestConvex<typeof schema>) {
  await t.run((ctx) => seedDemo(ctx));
  return PEOPLE;
}
