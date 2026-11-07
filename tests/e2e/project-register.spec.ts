import { expect, test } from "@playwright/test";

test("project equipment register requires sign-in", async ({ page }) => {
  await page.goto("/projects/synthetic-project");
  await expect(page).toHaveURL(/sign-in/);
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
});

test("equipment lookup requires sign-in", async ({ page }) => {
  await page.goto("/projects/synthetic-project/equipment?view=compact");
  await expect(page).toHaveURL(/sign-in/);
});

test("schedule import requires sign-in", async ({ page }) => {
  await page.goto("/projects/synthetic-project/import");
  await expect(page).toHaveURL(/sign-in/);
});

test("register tab requires sign-in", async ({ page }) => {
  await page.goto("/projects/synthetic-project/register");
  await expect(page).toHaveURL(/sign-in/);
});

test("project site visits require sign-in", async ({ page }) => {
  await page.goto("/projects/synthetic-project/visits");
  await expect(page).toHaveURL(/sign-in/);
});
