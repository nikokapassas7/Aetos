import { expect, test } from "@playwright/test";

test("team access page redirects signed-out visitors to sign-in", async ({
  page,
}) => {
  await page.goto("/firm/members");

  await expect(page).toHaveURL(/sign-in/);
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
});
