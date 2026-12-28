import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  timeout: 120000,
  expect: { timeout: 45000 },
  use: {
    baseURL: process.env.APP_URL || "http://localhost:3000",
    channel: process.env.CI ? undefined : "chrome",
  },
  workers: 1,
});
