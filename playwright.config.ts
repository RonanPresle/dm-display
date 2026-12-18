import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const API_PORT = process.env.E2E_API_PORT ?? "3101";
const WEB_PORT = process.env.E2E_WEB_PORT ?? "5179";
const API_URL = `http://127.0.0.1:${API_PORT}`;
const WEB_URL = `http://127.0.0.1:${WEB_PORT}`;
const fixtureDir = resolve(__dirname, "e2e/fixtures/data");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: WEB_URL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "pnpm --filter @dm-display/server start",
      url: `${API_URL}/api/worlds`,
      env: { ...process.env, DATA_DIR: fixtureDir, PORT: API_PORT },
      reuseExistingServer: false,
    },
    {
      command: `pnpm --filter @dm-display/web dev --host 127.0.0.1 --port ${WEB_PORT} --strictPort`,
      url: WEB_URL,
      env: { ...process.env, PORT: API_PORT },
      reuseExistingServer: false,
    },
  ],
});
