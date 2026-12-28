import { test, expect } from "@playwright/test";
test("landing, breakpoints, isolated demo, documents, tickets and MCP", async ({
  page,
  browser,
}) => {
  page.on("pageerror", (e) => console.log(e.message.slice(0, 300)));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Questions at work",
  );
  async function inspect(name: string) {
    for (const [width, height] of [
      [390, 844],
      [820, 1080],
      [1440, 960],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.screenshot({
        path: "docs/" + name + "-" + width + ".png",
        fullPage: width !== 390,
      });
    }
  }
  await inspect("home");
  await page.getByText("Try Live Demo").click();
  await expect(page.getByText("How can we help?")).toBeVisible();
  await inspect("workspace");
  await page.getByText("Find a document").click();
  await page.getByText("Add Travel expenses").click();
  await expect(page.getByText(/Travel expenses.md/)).toBeVisible();
  await page.getByText("My tickets", { exact: true }).click();
  await page.getByText("Create a ticket").click();
  await page.getByPlaceholder("Title", { exact: true }).fill("Laptop issue");
  await page
    .getByPlaceholder("Description")
    .fill("Laptop battery needs replacement");
  await page
    .getByRole("button", { name: "Create ticket", exact: true })
    .click();
  await expect(page.getByText("Laptop issue · Open")).toBeVisible();
  const other = await browser.newPage();
  await other.goto("/");
  await other.getByText("Try Live Demo").click();
  await other.getByText("My tickets", { exact: true }).click();
  await expect(other.getByText("No matching tickets.")).toBeVisible();
  await other.close();
  await expect(page.getByText("AI Lab")).toHaveCount(0);
  await page.getByText("Directory", { exact: true }).click();
  await page.getByText("Team leads").click();
  await expect(page.getByText(/Mina Park/)).toBeVisible();
});
test("hosted login, upload, indexing, retrieval, citations and agent", async ({
  page,
}) => {
  test.skip(!process.env.TEST_EMAIL);
  test.setTimeout(240000);
  await page.goto("/login");
  await page.getByLabel("Email").fill(process.env.TEST_EMAIL!);
  await page.getByLabel("Password").fill(process.env.TEST_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByText("Find a document").click();
  const key = crypto.randomUUID().slice(0, 8);
  await page.locator("input[type=file]").setInputFiles({
    name: key + ".txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Lost laptop " +
        key +
        " must be reported to Security within 15 minutes. Create an urgent Security ticket.",
    ),
  });
  await page.getByRole("checkbox", { name: /I confirm/ }).check();
  await page.getByRole("button", { name: "Upload document" }).click();
  await expect(page.getByText(key + ".txt · Searchable")).toBeVisible();
  await page.getByText("Search inside documents", { exact: true }).click();
  await page.getByPlaceholder(/Find a policy/).fill("Lost laptop " + key);
  await page
    .getByRole("button", { name: "Search", exact: true })
    .last()
    .click();
  await expect(page.getByText(new RegExp(key + ".txt"))).toBeVisible();
  await page.getByText("Ask a question", { exact: true }).click();
  await page
    .getByPlaceholder(/Ask a question/)
    .fill("How do I report lost laptop " + key + "?");
  await page.getByText("Ask", { exact: true }).click();
  await expect(page.getByText(/· Cited/).first()).toBeVisible();
  await page.getByRole("button", { name: "Get help", exact: true }).click();
  await page
    .getByPlaceholder("For example, I lost my work laptop")
    .fill("Lost laptop " + key + ". Please prepare a ticket.");
  await page.getByText("Show next steps").click();
  await page.getByText("Approve & create ticket").first().click();
  await expect(page.getByText(/Created ticket/).first()).toBeVisible();
  await page.getByLabel("Profile menu").click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/workspace");
  await expect(page).toHaveURL(/login/);
});
test("saved reviews show guidance and ticket outcomes without developer data", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { url: baseURL!, name: "kh-demo", value: "fixture" },
  ]);
  await page.route("**/api/hub", (route) =>
    route.fulfill({
      json: {
        demo: true,
        email: "Visitor",
        enabled: true,
        items: [
          {
            kind: "run",
            title: "Lost laptop",
            id: "review",
            created: new Date().toISOString(),
            updated: new Date().toISOString(),
            state: "Completed",
            data: {
              result: "private-id",
              steps: [
                { name: "Retrieve documents", ms: 300, result: {} },
                {
                  name: "Summarize",
                  ms: 500,
                  result: {
                    value: {
                      summary: "Contact Security promptly.",
                      actions: ["Report the device loss."],
                    },
                  },
                },
              ],
            },
          },
          {
            kind: "ticket",
            id: "private-id",
            title: "Lost equipment",
            state: "Open",
            data: {},
          },
        ],
      },
    }),
  );
  await page.goto("/workspace");
  await page.getByRole("button", { name: "Get help", exact: true }).click();
  await expect(page.getByText("Contact Security promptly.")).toBeVisible();
  await expect(page.getByText("Report the device loss.")).toBeVisible();
  await expect(page.getByText("Created ticket · Lost equipment")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(
    /Retrieve documents|private-id|300 ms|500 ms/,
  );
});
