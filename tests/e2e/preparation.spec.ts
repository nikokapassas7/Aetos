import { expect, test } from "@playwright/test";

test("project and visit preparation requires sign-in", async ({ page }) => {
  await page.goto("/projects");
  await expect(page).toHaveURL(/sign-in/);
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
});

test("individual visit preparation requires sign-in", async ({ page }) => {
  await page.goto("/visits/synthetic-visit/prepare");
  await expect(page).toHaveURL(/sign-in/);
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
});
