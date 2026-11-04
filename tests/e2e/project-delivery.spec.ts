import { expect, test } from "@playwright/test";

for (const path of ["/projects/synthetic-project/delivery", "/work"])
  test(`${path} requires sign-in`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/sign-in/);
    await expect(
      page.locator("main").getByRole("heading").first(),
    ).toBeVisible();
  });
