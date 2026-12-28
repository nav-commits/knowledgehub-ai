import { test, expect } from "@playwright/test";

test("privacy notice and per-file confirmation for administrators", async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto("/privacy");
  await expect(
    page.getByRole("heading", { name: "Privacy policy" }),
  ).toBeVisible();
  await context.addCookies([
    { url: baseURL!, name: "kh-demo", value: "fixture" },
  ]);
  let uploads = 0;
  await page.route("**/api/hub", async (route) => {
    if (route.request().headers()["content-type"]?.includes("multipart")) {
      uploads++;
      await route.fulfill({ json: { state: "Indexed" } });
      return;
    }
    await route.fulfill({
      json: {
        email: "admin@example.org",
        demo: false,
        role: "admin",
        items: [],
        enabled: true,
      },
    });
  });
  await page.goto("/workspace");
  await expect(
    page.getByText(/Google Gemini processes questions/),
  ).toBeVisible();
  await page.getByText("Find a document").click();
  const choose = () =>
    page
      .locator("input[type=file]")
      .setInputFiles({
        name: "example.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("synthetic"),
      });
  await choose();
  const submit = page.getByRole("button", { name: "Upload document" });
  await expect(submit).toBeDisabled();
  const box = page.getByRole("checkbox", { name: /I confirm/ });
  await box.check();
  await expect(submit).toBeEnabled();
  await choose();
  await expect(box).not.toBeChecked();
  expect(uploads).toBe(0);
  await box.check();
  await submit.click();
  await expect.poll(() => uploads).toBe(1);
});
