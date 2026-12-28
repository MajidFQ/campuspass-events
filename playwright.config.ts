import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { apiURL } from "./e2e/api";

if (existsSync(".env.local")) loadEnvFile(".env.local");

const baseURL = "http://localhost:3207";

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
  webServer: {
    command: "npm run build && npm start -- -H 127.0.0.1 -p 3207 > .next/playwright-server.log",
    timeout: 240000,
    env: { NEXTAUTH_URL: baseURL, NEXTAUTH_SECRET: randomUUID(), API_BASE_URL: apiURL },
    url: baseURL,
  },
});
