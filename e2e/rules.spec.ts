import { spawn } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";

const FIXTURE_DIR = resolve(__dirname, "fixtures/data");
const SERVER_ENTRY = resolve(__dirname, "../server/src/index.ts");
const PIERCE = ["Pierce", "Qualities", "soak"] as const;
const STAGGERED = ["Staggered", "States", "actions"] as const;
const btn = (root: Page | Locator, name: string) =>
  root.getByRole("button", { name, exact: true });
const rulesDialog = (page: Page) =>
  page.getByRole("dialog", { name: "Rules reference" });

async function startTempServer(dataDir: string) {
  const port = await new Promise<number>((res, rej) => {
    const s = createServer();
    s.once("error", rej).listen(0, "127.0.0.1", () => {
      const p = (s.address() as AddressInfo).port;
      s.close((err) => (err ? rej(err) : res(p)));
    });
  });
  const env = { ...process.env, DATA_DIR: dataDir, PORT: String(port) };
  const child = spawn(process.execPath, [SERVER_ENTRY], {
    env,
    stdio: "ignore",
  });
  const close = () =>
    child.exitCode !== null
      ? Promise.resolve()
      : new Promise<void>((r) => child.once("exit", () => r()).kill("SIGTERM"));
  const url = `http://127.0.0.1:${port}`;
  const ready = async () => {
    if (child.exitCode !== null) throw new Error(`Exit: ${child.exitCode}`);
    return (await fetch(`${url}/api/data`).catch(() => null))?.status;
  };
  try {
    await expect.poll(ready).toBe(200);
  } catch (err) {
    await close();
    throw err;
  }
  return { url, close };
}

async function expandCityGuard(page: Page) {
  await page.getByRole("tab", { name: "PNJ" }).click();
  const guard = page
    .getByRole("tabpanel", { name: "PNJ" })
    .locator("article", { hasText: "City Guard" });
  await btn(guard, "City Guard").click();
  return guard;
}

async function checkPopup(
  page: Page,
  trigger: Locator,
  [name, badge, strong]: readonly [string, string, string],
  dismiss?: () => Promise<void>,
) {
  await trigger.hover();
  const dialog = page.getByRole("dialog", { name });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(name);
  await expect(dialog).toContainText(badge);
  await expect(dialog.locator("strong")).toHaveText(strong);
  if (!dismiss) return dialog;
  await trigger.click();
  await expect(dialog).toHaveAttribute("data-pinned", "true");
  await page.mouse.move(0, 0);
  await expect(dialog).toBeVisible();
  await dismiss();
  await expect(dialog).toBeHidden();
  return dialog;
}

test("hides rules, warns on missing ref, pins popups", async ({ page }) => {
  await page.goto("/");
  const opts = page.getByLabel("Monde").locator("option");
  await expect(opts).toHaveText(["Tous les mondes", "eldoria", "frostholm"]);
  const warnings = page.getByRole("region", { name: "Data warnings" });
  await expect(warnings).toContainText("worlds/eldoria/npcs/city-guard.json");
  await expect(warnings).toContainText("states:missing");
  await expect(warnings).not.toContainText("critical-injuries.json");

  const guard = await expandCityGuard(page);
  const equip = guard.getByRole("region", { name: "Equipment" });
  await expect(equip).toContainText("Signal horn (Missing State)");
  await expect(equip).not.toContainText("[[");
  await expect(equip.getByRole("button")).toHaveCount(0);
  const esc = () => page.keyboard.press("Escape");
  const out = () => page.getByRole("heading", { name: "Écran du MJ" }).click();
  await checkPopup(page, btn(guard, "Pierce 2"), PIERCE, esc);
  await checkPopup(page, btn(guard, "Staggered"), STAGGERED, out);
});

test("triggers rule hover popup in Combat stats viewer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: /^Combat/ }).click();
  const combat = page.getByRole("tabpanel", { name: "Combat" });
  await combat.getByLabel("Select NPC").selectOption("City Guard (eldoria)");
  await btn(combat, "Add").click();
  await btn(page, "City Guard #1").click();
  const stats = page.getByRole("complementary", { name: "Combatant stats" });
  await checkPopup(page, btn(stats, "Pierce 2"), PIERCE);
});

test("filters, searches, and closes Rules drawer cleanly", async ({ page }) => {
  await page.goto("/");
  const scenarioTab = page.getByRole("tab", { name: "Scénario" });
  await scenarioTab.click();
  const rulesBtn = btn(page, "Règles");
  await rulesBtn.click();
  const drawer = rulesDialog(page);
  const cards = drawer.locator("article");
  await expect(cards).toHaveCount(4);
  await expect(btn(drawer, "Critical Injuries")).toHaveCount(0);
  for (const [pill, count, has, lacks] of [
    ["Qualities", 2, "Pierce", "Staggered"],
    ["States", 2, "Staggered", "Pierce"],
    ["All", 4, "Pierce", ""],
  ] as const) {
    await btn(drawer, pill).click();
    await expect(cards).toHaveCount(count);
    await expect(drawer).toContainText(has);
    if (lacks) await expect(drawer).not.toContainText(lacks);
  }
  const search = drawer.getByLabel("Search rules");
  for (const [query, expected] of [
    ["Vicious", "Vicious"],
    ["setback", "Disoriented"],
  ]) {
    await search.fill(query);
    await expect(cards).toHaveCount(1);
    await expect(drawer).toContainText(expected);
  }
  await btn(drawer, "Clear search").click();
  await expect(search).toHaveValue("");
  await expect(cards).toHaveCount(4);
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(scenarioTab).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Scénario" })).toBeVisible();
  await expect(rulesBtn).toBeFocused();
});

test("reloads edited rule on Refresh in popup and drawer", async ({ page }) => {
  const tempDir = await mkdtemp(join(tmpdir(), "dm-display-rules-e2e-"));
  let server: Awaited<ReturnType<typeof startTempServer>> | undefined;
  try {
    await cp(FIXTURE_DIR, tempDir, { recursive: true });
    server = await startTempServer(tempDir);
    const apiBase = server.url;
    await page.route("**/api/**", async (route) => {
      const { pathname, search } = new URL(route.request().url());
      const url = `${apiBase}${pathname}${search}`;
      await route.fulfill({ response: await route.fetch({ url }) });
    });
    await page.goto("/");
    const guard = await expandCityGuard(page);
    const qPath = join(tempDir, "common/rules/qualities.json");
    const raw = await readFile(qPath, "utf8");
    await writeFile(qPath, raw.replace("**soak**", "**armor**"));
    await btn(page, "Actualiser").click();
    const armor = ["Pierce", "Qualities", "armor"] as const;
    const popup = await checkPopup(page, btn(guard, "Pierce 2"), armor);
    await expect(popup).toContainText("Ignores armor equal to rating.");
    await page.keyboard.press("Escape");
    await btn(page, "Règles").click();
    const card = rulesDialog(page).locator("article", { hasText: "Pierce" });
    await expect(card).toContainText("Ignores armor equal to rating.");
    await expect(card.locator("strong")).toHaveText("armor");
  } finally {
    await server?.close();
    await rm(tempDir, { recursive: true, force: true });
  }
});
