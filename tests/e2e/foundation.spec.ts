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

  // Without sign-in keys the app shows no data, only a configuration note.
  await expect(page.getByText("Aetos", { exact: true }).first()).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: "Sign-in is not configured" }),
  ).toBeVisible();
  expect(pageErrors).toEqual([]);
});
