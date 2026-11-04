import { expect, test } from "@playwright/test";

test("evidence review requires sign-in", async ({ page }) => {
  await page.goto("/visits/synthetic-visit/review");
  await expect(page).toHaveURL(/sign-in/);
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
});

test("site reconciliation requires sign-in", async ({ page }) => {
  await page.goto("/visits/synthetic-visit/reconcile");
  await expect(page).toHaveURL(/sign-in/);
});
