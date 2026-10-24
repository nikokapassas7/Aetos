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
