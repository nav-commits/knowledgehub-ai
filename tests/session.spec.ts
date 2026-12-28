import { test, expect } from "@playwright/test";
test("home returns to the same workspace, profile settings and exit work on mobile", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.getByText("Try Live Demo").click();
  await expect(page.getByText("How can we help?")).toBeVisible();
  const session = async () =>
    (await context.cookies()).find((c) => c.name === "kh-demo")?.value;
  const before = await session();
  expect(Boolean(before)).toBe(true);
  await page.locator("aside .brand").click();
  await expect(page.getByText("Try Live Demo")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Exit demo" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.getByText("Return to Workspace").click();
  await expect(page.getByText("How can we help?")).toBeVisible();
  expect((await session()) === before).toBe(true);
  const menu = page.getByLabel("Profile menu");
  await menu.click();
  await page
    .locator(".profilePanel")
    .getByRole("button", { name: "Settings" })
    .click();
  await expect(page.getByText("Demo account")).toBeVisible();
  await menu.click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".profilePanel")).toBeHidden();
  await menu.click();
  await page.getByRole("button", { name: "Exit demo" }).click();
  await expect(page.getByText("Try Live Demo")).toBeVisible();
  expect(Boolean(await session())).toBe(false);
  await page.goBack();
  await expect(page.getByText("How can we help?")).not.toBeVisible();
  await page.goto("/workspace");
  await expect(page).toHaveURL(/\/login$/);
});
test("member homepage uses return and sign out controls", async ({ page }) => {
  let active = true;
  await page.route("**/api/hub", async (r) => {
    if (r.request().postDataJSON().op === "logout") active = false;
    await r.fulfill({ json: { session: active ? "member" : "guest" } });
  });
  await page.goto("/");
  await expect(page.getByText("Return to Workspace")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
});
