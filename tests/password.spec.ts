import { test, expect } from "@playwright/test";
test("reset form handles expired links, mismatch and success without sending email", async ({
  page,
}) => {
  const actions: string[] = [];
  await page.route("**/api/hub", async (route) => {
    const op = route.request().postDataJSON().op;
    actions.push(op);
    await route.fulfill({ json: {} });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(
    page.getByRole("heading", { name: "Forgot password?" }),
  ).toBeVisible();
  await page.getByLabel("Email").fill("test@example.org");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("check your inbox");
  await page.goto("/reset-password#error=access_denied&error_code=otp_expired");
  await expect(page.getByText(/missing, expired/)).toBeVisible();
  await page.goto("/reset-password?code=" + crypto.randomUUID());
  await expect(page.getByLabel("New password", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/reset-password$/);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  const value = crypto.randomUUID();
  await page.getByLabel("New password", { exact: true }).fill(value);
  const confirm = page.getByLabel("Confirm new password");
  await confirm.fill(crypto.randomUUID());
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "don't match",
  );
  expect(actions).toEqual(["forgot"]);
  await confirm.fill(value);
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("status")).toContainText("Password updated");
  expect(actions).toEqual(["forgot", "resetPassword"]);
});
