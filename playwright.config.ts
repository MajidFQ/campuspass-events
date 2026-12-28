import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

if (existsSync(".env.local")) loadEnvFile(".env.local");

const baseURL = "http://localhost:3207";
const api = "http://127.0.0.1:5207/api";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 45000,
  reporter: "list",
  use: {
    baseURL,
    browserName: "chromium",
    channel:
      process.env.PLAYWRIGHT_CHANNEL ||
      (existsSync("/usr/bin/google-chrome") ? "chrome" : undefined),
  },
  webServer: [
    {
      command: "npm run api",
      env: { PORT: "5207", DATABASE_PATH: ":memory:" },
      url: api + "/v1/resources",
    },
    {
      command: "npm run start -- -H 127.0.0.1 -p 3207",
      env: { NEXTAUTH_URL: baseURL, API_BASE_URL: api },
      url: baseURL,
    },
  ],
});
