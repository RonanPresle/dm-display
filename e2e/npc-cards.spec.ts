import { spawn } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";

const FIXTURE_DIR = resolve(__dirname, "fixtures/data");
const SERVER_ENTRY = resolve(__dirname, "../server/src/index.ts");
const GUARD_PORTRAIT = "/api/worlds/eldoria/images/pnj/city-guard.png";
const npcPanel = async (page: Page) => {
  await page.getByRole("tab", { name: "PNJ" }).click();
  return page.getByRole("tabpanel", { name: "PNJ" });
};
const npcCard = (panel: Locator, name: string) =>
  panel.locator("article", { hasText: name });

async function startTempServer(dataDir: string) {
  const port = await new Promise<number>((res, rej) => {
    const s = createServer();
    s.once("error", rej).listen(0, "127.0.0.1", () => {
      const p = (s.address() as AddressInfo).port;
      s.close((err) => (err ? rej(err) : res(p)));
    });
  });
  const child = spawn(process.execPath, [SERVER_ENTRY], {
    env: { ...process.env, DATA_DIR: dataDir, PORT: String(port) },
    stdio: "ignore",
  });
  const close = () =>
    child.exitCode !== null
      ? Promise.resolve()
      : new Promise<void>((res) => {
          child.once("exit", () => res());
          child.kill("SIGTERM");
        });
  const url = `http://127.0.0.1:${port}`;
  try {
    await expect
      .poll(async () => {
        if (child.exitCode !== null)
          throw new Error(`Server exited: ${child.exitCode}`);
        return (await fetch(`${url}/api/worlds`).catch(() => null))?.status;
      })
      .toBe(200);
  } catch (err) {
    await close();
    throw err;
  }
  return { url, close };
}

test("filters NPC cards by world and expands stat block", async ({ page }) => {
  await page.goto("/");
  const worldFilter = page.getByLabel("Monde");
  const panel = await npcPanel(page);
  const guard = npcCard(panel, "City Guard");
  const mage = npcCard(panel, "Frost Mage");

  await expect(panel).toContainText("2 NPCs");
  await expect(guard).toContainText("eldoria");
  await expect(mage).toContainText("frostholm");

  await worldFilter.selectOption("eldoria");
  await expect(guard).toBeVisible();
  await expect(mage).toBeHidden();
  await expect(guard).not.toContainText("eldoria");

  await worldFilter.selectOption("frostholm");
  await expect(mage).toContainText("Strain 16");
  await expect(guard).toBeHidden();

  await worldFilter.selectOption("eldoria");
  const toggle = guard.getByRole("button", { name: "City Guard", exact: true });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");

  await expect(guard.getByRole("definition").first()).toHaveText("3");
  await expect(guard.getByLabel("Characteristics")).toContainText("Brawn");
  for (const [name, text] of [
    ["Skills", "Melee (Light) 2"],
    ["Abilities", "Shield Wall"],
    ["Weapons", "Shortsword"],
    ["DM Notes", "Watches the eastern gate."],
  ]) {
    await expect(guard.getByRole("region", { name })).toContainText(text);
  }
});

test("searches NPCs by name and abilities", async ({ page }) => {
  await page.goto("/");
  const panel = await npcPanel(page);
  const search = page.getByLabel("Search NPCs");
  const guard = npcCard(panel, "City Guard");
  const mage = npcCard(panel, "Frost Mage");

  await search.fill("City Guard");
  await expect(panel).toContainText("1 of 2 NPCs");
  await expect(guard).toBeVisible();
  await expect(mage).toBeHidden();

  await search.fill("Frostbite Aura");
  await expect(panel).toContainText("1 of 2 NPCs");
  await expect(mage).toBeVisible();
  await expect(guard).toBeHidden();

  await search.fill("Dragon");
  await expect(panel).toContainText("0 of 2 NPCs");
  await expect(panel).toContainText('No NPCs match "Dragon".');

  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(search).toHaveValue("");
  await expect(panel).toContainText("2 NPCs");
  await expect(guard).toBeVisible();
  await expect(mage).toBeVisible();
});

test("opens player-safe portrait modal and closes it", async ({ page }) => {
  await page.goto("/");
  await npcPanel(page);
  const zoom = page.getByRole("button", {
    name: "Zoom portrait of City Guard",
  });
  await zoom.click();

  const dialog = page.getByRole("dialog", { name: "Portrait preview" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("backdrop-filter", /blur\(/);
  await expect(dialog.locator("*")).toHaveCount(1);
  await expect(dialog).toHaveText("");
  for (const text of ["City Guard", "Soak", "Watches the eastern gate."]) {
    await expect(dialog).not.toContainText(text);
  }

  const img = dialog.getByRole("img", { name: "NPC portrait" });
  await expect(img).toBeVisible();
  await expect(img).toHaveAttribute("src", GUARD_PORTRAIT);
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0);

  await img.click();
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(zoom).toBeFocused();

  await zoom.click();
  await expect(dialog).toBeVisible();
  await dialog.click({ position: { x: 8, y: 8 } });
  await expect(dialog).toBeHidden();
});

test("reloads disk edits on Refresh without server restart", async ({
  page,
}) => {
  const tempDir = await mkdtemp(join(tmpdir(), "dm-display-e2e-"));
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
    const panel = await npcPanel(page);
    const guard = npcCard(panel, "City Guard");
    await expect(guard).toContainText("Wounds 12");

    const guardPath = join(tempDir, "worlds/eldoria/npcs/city-guard.json");
    const data = JSON.parse(await readFile(guardPath, "utf8")) as object;
    await writeFile(
      guardPath,
      JSON.stringify({ ...data, name: "Veteran Guard", woundThreshold: 18 }),
    );

    await page.getByRole("button", { name: "Actualiser" }).click();

    const veteran = npcCard(panel, "Veteran Guard");
    await expect(veteran).toBeVisible();
    await expect(veteran).toContainText("Wounds 18");
    await expect(guard).toBeHidden();
  } finally {
    await server?.close();
    await rm(tempDir, { recursive: true, force: true });
  }
});
