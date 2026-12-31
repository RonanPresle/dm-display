import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const btn = (root: Page | Locator, name: string) =>
  root.getByRole("button", { name, exact: true });
const card = (root: Locator, text: string) =>
  root.locator("article", { hasText: text });
const dlg = (page: Page, name: string) => page.getByRole("dialog", { name });
// Official talents from the code (520, 137 ranked): 72 Core (25 ranked), 20 Expanded Player's Guide (1), 63 Realms of Terrinoth (7), 59 Shadow of the Beanstalk (9), 306 Genesys Talents Expanded (95); plus the 3 Custom fixture ones (1 ranked).
const OFFICIAL = 520;
const ALL = OFFICIAL + 3;
const RANKED = 138;
const openTab = async (page: Page, name: string) => {
  await page.getByRole("tab", { name }).click();
  return page.getByRole("tabpanel", { name });
};

async function readCatalog(path: string) {
  const catalog: { entries: unknown[] } = JSON.parse(
    await readFile(path, "utf8"),
  );
  return catalog;
}

test("hides talents world and follows the screen Language", async ({
  page,
}) => {
  await page.goto("/");
  const worlds = page.getByLabel("Monde", { exact: true }).locator("option");
  await expect(worlds).toHaveText(["Tous les mondes", "eldoria", "frostholm"]);
  const panel = await openTab(page, "Talents");
  await expect(panel.getByRole("group")).toHaveCount(0);
  await expect(panel.locator("article")).toHaveCount(ALL);
  await expect(card(panel, "Culture à la carte")).not.toContainText("Maison");
  await expect(card(panel, "Culture à la carte")).not.toContainText("seul");
  await expect(card(panel, "Posture de fer")).toContainText("Maison");
  await expect(card(panel, "Quick Step")).toContainText("EN seul");
  await expect(card(panel, "Égide de garde")).toContainText("Maison");

  await page.keyboard.press("l");
  await expect(card(panel, "Iron Stance")).toContainText("+1 Soak");
  await expect(card(panel, "Quick Step")).not.toContainText("only");
  const ward = card(panel, "Égide de garde");
  await expect(ward).toContainText("FR only");
  await expect(ward.getByRole("heading")).toHaveAttribute("lang", "fr");
  await expect(ward).toContainText("Homebrew");
});

test("searches cross-language and filters metadata", async ({ page }) => {
  await page.goto("/");
  const panel = await openTab(page, "Talents");
  const cards = panel.locator("article");
  await panel.getByLabel("Rechercher des talents").fill("Iron Stance");
  await expect(cards).toHaveCount(1);
  await expect(panel).toContainText("Posture de fer");
  await btn(panel, "Effacer").first().click();
  await expect(cards).toHaveCount(ALL);
  await page.keyboard.press("l");
  await panel.getByLabel("Search talents").fill("posture de fer");
  await expect(cards).toHaveCount(1);
  await expect(panel).toContainText("Iron Stance");
  await btn(panel, "Clear").first().click();
  await page.keyboard.press("l");

  for (const [label, val, count, has, lacks] of [
    ["Origine", "official", OFFICIAL, "Culture à la carte", "Égide de garde"],
    ["Origine", "custom", ALL - OFFICIAL, "Égide de garde", "Culture"],
    ["Origine", "all", ALL, "Posture de fer", ""],
    ["Rang", "2", 123, "Quick Step", "Posture de fer"],
    ["Activation", "active-maneuver", 10, "Quick Step", ""],
    ["Cumulable", "ranked", 3, "", ""],
  ] as const) {
    await panel.getByLabel(label).selectOption(val);
    await expect(cards).toHaveCount(count);
    if (has) await expect(panel).toContainText(has);
    if (lacks) await expect(panel).not.toContainText(lacks);
  }
  await btn(panel, "Effacer").first().click();
  await expect(cards).toHaveCount(ALL);
  await panel.getByLabel("Cumulable").selectOption("ranked");
  await expect(cards).toHaveCount(RANKED);
  await expect(panel).toContainText("Posture de fer");
  await btn(panel, "Effacer").first().click();
  await expect(cards).toHaveCount(ALL);
});

test("pins rule, talent, and nested rule popups", async ({ page }) => {
  await page.goto("/");
  const panel = await openTab(page, "Talents");
  const disBtn = btn(card(panel, "Posture de fer"), "Désorienté");
  const disDlg = dlg(page, "Désorienté");
  await disBtn.hover();
  await expect(disDlg).toContainText("État");
  await expect(disDlg).toContainText("dé de malus");
  await disBtn.click();
  await expect(disDlg).toHaveAttribute("data-pinned", "true");
  await page.mouse.move(0, 0);
  await expect(disDlg).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(disDlg).toBeHidden();

  const npcs = await openTab(page, "PNJ");
  await btn(card(npcs, "City Guard"), "City Guard").click();
  const guard = npcs.getByRole("complementary", { name: "Fiche du PNJ" });
  const talReg = guard.getByRole("region", { name: "Talents" });
  await expect(talReg).toContainText("Holds the gate.");
  const tBtn = btn(guard, "Posture de fer 2");
  await tBtn.hover();
  const frDlg = dlg(page, "Posture de fer");
  for (const t of ["Rang 1", "Passif", "Cumulable"]) {
    await expect(frDlg).toContainText(t);
  }
  await expect(frDlg.locator("strong")).toHaveText("+1 Encaissement");
  await tBtn.click();
  await expect(frDlg).toHaveAttribute("data-pinned", "true");
  await page.mouse.move(0, 0);
  await btn(frDlg, "Désorienté").hover();
  await expect(disDlg).toContainText("dé de malus");
  await btn(frDlg, "Désorienté").click();
  await expect(disDlg).toHaveAttribute("data-pinned", "true");
  await page.keyboard.press("Escape");
  await expect(disDlg).toBeHidden();
  await expect(frDlg).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(frDlg).toBeHidden();
});

test("reloads edited and custom talents on Refresh", async ({ page }) => {
  await withTempServer(page, "dm-display-talents-e2e-", async (tempDir) => {
    await page.goto("/");
    const panel = await openTab(page, "Talents");
    await expect(panel.locator("article")).toHaveCount(ALL);
    const path = join(tempDir, "common/talents.json");
    const spark = {
      id: "arcane-spark",
      tier: 3,
      activation: "active-action",
      ranked: false,
      name: "Étincelle arcanique",
      description: "Canalise l'éther.",
    };
    const catalog = await readCatalog(path);
    catalog.entries.push(spark);
    const edited = JSON.stringify(catalog);
    await writeFile(path, edited.replace("Posture de fer", "Posture d'acier"));
    await btn(page, "Actualiser").click();
    await expect(panel.locator("article")).toHaveCount(ALL + 1);
    await expect(card(panel, "Posture d'acier")).toBeVisible();
    await expect(panel).not.toContainText("Posture de fer");
    await expect(card(panel, "Étincelle arcanique")).toContainText("Maison");
  });
});

test("filters survive Page and World changes, not a reload", async ({
  page,
}) => {
  await page.goto("/");
  const panel = await openTab(page, "Talents");
  const search = panel.getByLabel("Rechercher des talents");
  await expect(btn(panel, "Effacer")).toHaveCount(0);
  await expect(panel).toContainText(`${ALL} talents`);

  await search.fill("POSTURE");
  await panel.getByLabel("Origine").selectOption("custom");
  await expect(panel).toContainText(`1 sur ${ALL} talents`);

  await openTab(page, "PNJ");
  await page.getByLabel("Monde", { exact: true }).selectOption("frostholm");
  await openTab(page, "Talents");
  await expect(search).toHaveValue("POSTURE");
  await expect(panel.getByLabel("Origine")).toHaveValue("custom");

  await search.fill("zzz");
  await expect(panel).toContainText("Aucun talent ne correspond aux filtres.");
  await btn(panel, "Effacer").last().click();
  await expect(panel).toContainText(`${ALL} talents`);

  await search.fill("posture");
  await page.reload();
  await openTab(page, "Talents");
  await expect(search).toHaveValue("");
});

test("the Talents Filter bar matches the canvas in dark at 1440x900", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const panel = await openTab(page, "Talents");
  await panel.getByLabel("Rechercher des talents").fill("posture");
  await expect(btn(panel, "Effacer")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await panel.getByLabel("Rechercher des talents").hover();
  const bar = panel.getByRole("heading", { name: "Talents" }).locator("..");
  await expect(bar).toHaveScreenshot("talents-filter-bar-dark.png");
});

test("Voir dans Talents opens the talent first, highlighted until a filter changes", async ({
  page,
}) => {
  await withTempServer(page, "dm-display-talents-e2e-", async (tempDir) => {
    const hub = {
      id: "hub",
      tier: 4,
      activation: "passive",
      ranked: false,
      name: "Carrefour",
      description: "Voir [[talents:iron-stance]].",
    };
    const path = join(tempDir, "common/talents.json");
    const catalog = await readCatalog(path);
    catalog.entries.push(hub);
    await writeFile(path, JSON.stringify(catalog));
    await page.goto("/");
    const panel = await openTab(page, "Talents");
    await panel.getByLabel("Origine").selectOption("custom");
    await btn(panel, "Posture de fer").click();
    await btn(page, "Voir dans Talents").click();

    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(panel.getByLabel("Rechercher des talents")).toHaveValue(
      "Posture de fer",
    );
    await expect(panel.getByLabel("Origine")).toHaveValue("all");
    const first = panel.locator("article").first();
    await expect(first).toContainText("Posture de fer");
    await expect(first).toHaveClass(/border-accent/);

    await panel.getByLabel("Rang").selectOption("1");
    await expect(first).not.toHaveClass(/border-accent/);
  });
});

test("an Official talent card shows its book, a Custom one its source", async ({
  page,
}) => {
  await page.goto("/");
  const panel = await openTab(page, "Talents");
  await expect(card(panel, "Culture à la carte")).toContainText(
    "Livre de base",
  );
  await expect(card(panel, "Égide de garde")).not.toContainText(
    "Livre de base",
  );
  await page.keyboard.press("l");
  await expect(card(panel, "Grit")).toContainText("Core Rulebook");
});
