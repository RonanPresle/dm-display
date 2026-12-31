import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

/** A port the OS has just handed out, so concurrent runs cannot collide. */
const freePort = (): string =>
  execFileSync(
    process.execPath,
    [
      "-e",
      "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})",
    ],
    { encoding: "utf8" },
  ).trim();

/**
 * The config loads again in every worker: the first load stores its ports in
 * the environment, which the workers inherit. CI keeps fixed ports.
 */
const pickPort = (name: string, ci: string): string => {
  const port = process.env[name] ?? (process.env.CI ? ci : freePort());
  process.env[name] = port;
  return port;
};

const API_PORT = pickPort("E2E_API_PORT", "3101");
const WEB_PORT = pickPort("E2E_WEB_PORT", "5179");
const API_URL = `http://127.0.0.1:${API_PORT}`;
const WEB_URL = `http://127.0.0.1:${WEB_PORT}`;
const fixtureDir = resolve(__dirname, "e2e/fixtures/data");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // A loaded machine (parallel agents, CI) can take past 5 s to load a Page.
  // The default, half the cores, starves a shared one; CI keeps it.
  ...(process.env.CI ? {} : { workers: 4 }),
  timeout: 90_000,
  expect: { timeout: 20_000 },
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
