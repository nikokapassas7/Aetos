import { expect, test } from "@playwright/test";

test("the engineer home screen renders in a real browser", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");

  if (new URL(page.url()).pathname.startsWith("/sign-in")) {
    await expect(page.getByRole("main")).toBeVisible();
    await expect(
      page.locator("main").getByRole("heading").first(),
    ).toBeVisible();
    expect(pageErrors).toEqual([]);
    return;
  }

  await expect(page.getByRole("img", { name: "Aetos" })).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: "Home" }),
  ).toBeVisible();
  await expect(
    page.getByText("Sample data · Sign-in is not available in this preview."),
  ).toBeVisible();
  await expect(page.getByText("Your projects, in focus.")).toHaveCount(0);
  await expect(page.getByText("Briarwood Tower")).toBeVisible();
  expect(pageErrors).toEqual([]);
});
