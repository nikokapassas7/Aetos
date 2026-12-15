import { expect, test } from "@playwright/test";

test("sign-in route shows an understandable setup or sign-in screen", async ({
  page,
}) => {
  await page.goto("/sign-in");

  const setupMessage = page.getByRole("heading", {
    name: "Sign-in is not connected yet",
  });
  if (await setupMessage.isVisible().catch(() => false)) {
    await expect(
      page.getByText(/No customer records are available until sign-in/),
    ).toBeVisible();
    return;
  }

  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
});

test("sign-up route is publicly reachable", async ({ page }) => {
  await page.goto("/sign-up");

  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
});

test("test-profile switcher is absent from production builds", async ({
  page,
  request,
}) => {
  // Refused one way or another (404 from the route, or the sign-in guard),
  // and never redirected to a page that could list profiles.
  const profiles = await request.get("/api/dev/profiles", {
    maxRedirects: 0,
  });
  expect(profiles.ok()).toBe(false);

  await page.goto("/sign-in");
  await expect(page.getByRole("main")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Open test profiles" }),
  ).toHaveCount(0);
});
