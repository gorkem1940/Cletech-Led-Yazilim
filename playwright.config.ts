import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { passwordHash } from "./lib/access.ts";
const testConfig = { DB_PATH: ":memory:", SECURE_COOKIE: "false" };
export default defineConfig({
  testMatch: "tests/*.spec.ts",
  workers: 1,
  timeout: 22000,
  use: {
    baseURL: "http://localhost:3120",
    launchOptions: existsSync("/usr/bin/chromium")
      ? { executablePath: "/usr/bin/chromium" }
      : {},
  },
  webServer: [
    {
      command: "npx next start -p 3120 -H 127.0.0.1",
      url: "http://127.0.0.1:3120",
      env: {
        ...testConfig,
        EMBED_PREVIEW: "true",
        ADMIN_HASH: passwordHash("test-admin"),
        SALES_HASH: passwordHash("test-sales"),
      },
    },
    {
      command: "npx next start -p 3121 -H 127.0.0.1",
      url: "http://127.0.0.1:3121",
      env: {
        ...testConfig,
        EMBED_PREVIEW: "false",
        ADMIN_HASH: passwordHash("test-admin"),
        SALES_HASH: passwordHash("test-sales"),
      },
    },
  ],
});
