import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const btn = (root: Page | Locator, name: string) =>
  root.getByRole("button", { name, exact: true });
const card = (root: Locator, text: string) =>
  root.locator("article", { hasText: text });
const dlg = (page: Page, name: string) => page.getByRole("dialog", { name });
const openTab = async (page: Page, name: string) => {
  await page.getByRole("tab", { name }).click();
  return page.getByRole("tabpanel", { name });
};

test("hides talents world, persists FR/EN, peeks", async ({ page }) => {
  await page.goto("/");
  const worlds = page.getByLabel("Monde").locator("option");
  await expect(worlds).toHaveText(["Tous les mondes", "eldoria", "frostholm"]);
  const panel = await openTab(page, "Talents");
  const lang = panel.getByRole("group", { name: "Talent language" });
  await expect(btn(lang, "FR")).toHaveAttribute("aria-pressed", "true");
  await expect(panel.locator("article")).toHaveCount(3);
  await expect(card(panel, "Posture de fer")).not.toContainText("Custom");
  await expect(card(panel, "Quick Step")).toContainText("EN only");
  await expect(card(panel, "Égide de garde")).toContainText("Custom");

  await btn(lang, "EN").click();
  await expect(card(panel, "Iron Stance")).toBeVisible();
  await expect(card(panel, "Quick Step")).not.toContainText("EN only");
  await expect(card(panel, "Shield Ward")).toContainText("Custom");

  await page.reload();
  const rel = await openTab(page, "Talents");
  const rLang = rel.getByRole("group", { name: "Talent language" });
  await expect(btn(rLang, "EN")).toHaveAttribute("aria-pressed", "true");
  await btn(card(rel, "Iron Stance"), "FR").click();
  await expect(card(rel, "Posture de fer")).toContainText("+1 Encaissement");
  await expect(card(rel, "Shield Ward")).toContainText("Reduces melee damage.");
});

test("searches cross-language and filters metadata", async ({ page }) => {
  await page.goto("/");
  const panel = await openTab(page, "Talents");
  const cards = panel.locator("article");
  await panel.getByLabel("Search talents").fill("Iron Stance");
  await expect(cards).toHaveCount(1);
  await expect(panel).toContainText("Posture de fer");
  await btn(panel, "Clear filters").click();
  await expect(cards).toHaveCount(3);

  for (const [label, val, count, has, lacks] of [
    ["Filter by origin", "official", 2, "Quick Step", "Égide de garde"],
    ["Filter by origin", "custom", 1, "Égide de garde", "Quick Step"],
    ["Filter by origin", "all", 3, "Posture de fer", ""],
    ["Filter by tier", "2", 2, "Quick Step", "Posture de fer"],
    ["Filter by activation", "active-maneuver", 1, "Quick Step", ""],
    ["Filter by ranked", "ranked", 0, "", ""],
  ] as const) {
    await panel.getByLabel(label).selectOption(val);
    await expect(cards).toHaveCount(count);
    if (has) await expect(panel).toContainText(has);
    if (lacks) await expect(panel).not.toContainText(lacks);
  }
  await btn(panel, "Clear filters").click();
  await expect(cards).toHaveCount(3);
  await panel.getByLabel("Filter by ranked").selectOption("ranked");
  await expect(cards).toHaveCount(1);
  await expect(panel).toContainText("Posture de fer");
  await btn(panel, "Clear filters").click();
  await expect(cards).toHaveCount(3);
});

test("pins rule, talent, and nested rule popups", async ({ page }) => {
  await page.goto("/");
  const panel = await openTab(page, "Talents");
  const disBtn = btn(card(panel, "Posture de fer"), "Disoriented");
  const disDlg = dlg(page, "Disoriented");
  await disBtn.hover();
  await expect(disDlg).toContainText("États");
  await expect(disDlg).toContainText("Adds 1 setback die.");
  await disBtn.click();
  await expect(disDlg).toHaveAttribute("data-pinned", "true");
  await page.mouse.move(0, 0);
  await expect(disDlg).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(disDlg).toBeHidden();

  const npcs = await openTab(page, "PNJ");
  const guard = card(npcs, "City Guard");
  await btn(guard, "City Guard").click();
  const talReg = guard.getByRole("region", { name: "Talents" });
  await expect(talReg).toContainText("Holds the gate.");
  const tBtn = btn(guard, "Iron Stance 2");
  await tBtn.hover();
  const frDlg = dlg(page, "Posture de fer");
  for (const t of ["Tier 1", "Passive", "Ranked: Yes", "Synthetic Core"]) {
    await expect(frDlg).toContainText(t);
  }
  await expect(frDlg.locator("strong")).toHaveText("+1 Encaissement");
  await tBtn.click();
  await expect(frDlg).toHaveAttribute("data-pinned", "true");
  await page.mouse.move(0, 0);
  await btn(frDlg, "EN").click();

  const enDlg = dlg(page, "Iron Stance");
  await expect(enDlg).toHaveAttribute("data-pinned", "true");
  await expect(enDlg.locator("strong")).toHaveText("+1 Soak");
  await btn(enDlg, "Disoriented").hover();
  await expect(disDlg).toContainText("Adds 1 setback die.");
  await btn(enDlg, "Disoriented").click();
  await expect(disDlg).toHaveAttribute("data-pinned", "true");
  await page.keyboard.press("Escape");
  await expect(disDlg).toBeHidden();
  await expect(enDlg).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(enDlg).toBeHidden();
});

test("reloads edited and custom talents on Refresh", async ({ page }) => {
  await withTempServer(page, "dm-display-talents-e2e-", async (tempDir) => {
    await page.goto("/");
    const panel = await openTab(page, "Talents");
    await expect(panel.locator("article")).toHaveCount(3);
    const corePath = join(tempDir, "common/talents/core.json");
    const raw = await readFile(corePath, "utf8");
    await writeFile(corePath, raw.replace("Posture de fer", "Posture d'acier"));
    const customJson = `[{"id":"arcane-spark","tier":3,"activation":"active-action","ranked":false,"fr":{"name":"Étincelle arcanique","description":"Canalise l'éther."}}]`;
    await writeFile(
      join(tempDir, "common/talents/custom/extra.json"),
      customJson,
    );
    await btn(page, "Actualiser").click();
    await expect(panel.locator("article")).toHaveCount(4);
    await expect(card(panel, "Posture d'acier")).toBeVisible();
    await expect(panel).not.toContainText("Posture de fer");
    await expect(card(panel, "Étincelle arcanique")).toContainText("Custom");
  });
});
