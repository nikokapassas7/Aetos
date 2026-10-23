import { expect, test } from "@playwright/test";

test("suggestion review requires sign-in", async ({ page }) => {
  await page.goto("/visits/synthetic-visit/review/suggestions");
  await expect(page).toHaveURL(/sign-in/);
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
});
