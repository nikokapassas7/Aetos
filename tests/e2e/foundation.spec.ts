import { expect, test } from "@playwright/test";

test("the web foundation renders in a real browser", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Site Visit",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Foundation status" }),
  ).toBeVisible();
  expect(pageErrors).toEqual([]);
});

