import { expect, test } from "@playwright/test";

test("change review requires sign-in", async ({ page }) => {
  await page.goto("/projects/synthetic-project/changes");
  await expect(page).toHaveURL(/sign-in/);
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
});

test("change impact requires sign-in", async ({ page }) => {
  await page.goto("/projects/synthetic-project/impact");
  await expect(page).toHaveURL(/sign-in/);
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
});
