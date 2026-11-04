import { expect, test } from "@playwright/test";

test("issue packages require sign-in", async ({ page }) => {
  await page.goto("/projects/synthetic-project/issues");
  await expect(page).toHaveURL(/sign-in/);
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
});
