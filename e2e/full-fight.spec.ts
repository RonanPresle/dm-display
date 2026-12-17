import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const panelOf = (page: Page) => page.getByRole("tabpanel", { name: "Combat" });
const cardOf = (page: Page, title: string) =>
  panelOf(page)
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });

async function add(page: Page, option: string, qty = 1) {
  const form = panelOf(page).getByRole("form", {
    name: "Ajouter des adversaires",
  });
  await form.getByLabel("PNJ à ajouter").selectOption({ label: option });
  await form.getByLabel("Quantité").fill(String(qty));
  await form.getByRole("button", { name: "Ajouter", exact: true }).click();
}

async function setCounter(card: Locator, name: string, value: number) {
  await card.getByRole("button", { name, exact: true }).click();
  const field = card.getByRole("spinbutton", { name, exact: true });
  await field.fill(String(value));
  await field.press("Enter");
}

test("runs a full fight from the Combat Page, in French then English", async ({
  page,
}) => {
  await withTempServer(page, "dm-display-fight-e2e-", async (tempDir) => {
    const dir = join(tempDir, "worlds/eldoria/npcs");
    const guard = JSON.parse(
      await readFile(join(dir, "city-guard.json"), "utf8"),
    );
    await writeFile(
      join(dir, "skeleton-horde.json"),
      JSON.stringify({
        ...guard,
        name: "Skeleton Horde",
        type: "minion",
        woundThreshold: 5,
      }),
    );
    await page.goto("/");
    await page.getByRole("tab", { name: /^Combat/ }).click();
    const panel = panelOf(page);

    // Adversaries: a rival, a nemesis and one Minion group of three.
    await add(page, "City Guard (eldoria)");
    await add(page, "Frost Mage (frostholm)");
    await add(page, "Skeleton Horde (eldoria)", 3);
    await expect(panel).toContainText("3 combattants");
    const guardCard = cardOf(page, "City Guard (1)");
    const mage = cardOf(page, "Frost Mage (2)");
    const horde = cardOf(page, "Skeleton Horde (3)");
    await expect(horde).toContainText("3/3 sbires");

    // Slots and Rounds: a PC slot first, then the NPC slots filled by Tokens.
    await panel.getByRole("button", { name: "+ Créneau PJ" }).click();
    await panel.getByRole("button", { name: "Suivant" }).click();
    await expect(panel).toContainText("Au tour de PNJ · qui joue ?");
    await page.getByRole("button", { name: "Joue : Frost Mage (2)" }).click();
    await expect(mage).toHaveAttribute("data-acted", "true");
    await panel
      .getByRole("button", { name: "Faire jouer City Guard (1)" })
      .click();
    await expect(guardCard).toHaveAttribute("data-acted", "true");
    await panel.getByRole("button", { name: "Suivant" }).click();
    await expect(panel.getByRole("heading", { name: "Round 2" })).toBeVisible();
    await expect(guardCard).toHaveAttribute("data-acted", "false");

    // Damage, strain, Conditions and Critical Injuries.
    await setCounter(horde, "Blessures", 6);
    await expect(horde).toContainText("2/3 sbires");
    await setCounter(mage, "Stress", 5);
    await mage
      .getByRole("combobox", { name: "+ État" })
      .selectOption("staggered");
    await mage.getByRole("button", { name: "Critique" }).click();
    await mage.getByRole("textbox", { name: /Total final/ }).fill("33");
    await mage.getByRole("textbox", { name: /Total final/ }).press("Enter");
    await expect(
      mage.getByRole("list", { name: "Blessures critiques" }),
    ).toContainText("Chancelant");
    await mage
      .getByRole("button", { name: "Retirer l’état Chancelant" })
      .click();
    await expect(
      mage.getByRole("list", { name: "États" }).getByRole("button", {
        name: "Retirer l’état Chancelant",
      }),
    ).toHaveCount(0);
    await mage.getByRole("button", { name: /^Soigner / }).click();
    await expect(
      mage.getByRole("list", { name: "Blessures critiques" }),
    ).toBeHidden();

    // Out of the fight, then the English text.
    await setCounter(guardCard, "Blessures", 13);
    await expect(guardCard).toHaveAttribute("data-incapacitated", "true");
    await expect(guardCard.getByText("Hors de combat")).toBeVisible();
    await page.keyboard.press("l");
    await expect(guardCard.getByText("Incapacitated")).toBeVisible();
    await expect(panel.getByRole("button", { name: "Next" })).toBeVisible();
    await expect(panel.getByRole("button", { name: "Reset" })).toBeVisible();
    await expect(
      panel.getByRole("button", { name: "Clear combat" }),
    ).toBeVisible();
    await expect(horde).toContainText("2/3 minions");

    // Reset the turn order, then clear the fight.
    await panel.getByRole("button", { name: "Reset" }).click();
    await expect(panel.getByRole("heading", { name: "Round 1" })).toBeVisible();
    await panel.getByRole("button", { name: "Clear combat" }).click();
    await panel.getByRole("button", { name: "Confirm" }).click();
    await expect(panel.getByRole("article")).toHaveCount(0);
  });
});

test("the Combat Page matches the GM Screen v2 canvas in dark at 1440×900", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("tab", { name: /^Combat/ }).click();
  const panel = panelOf(page);
  await panel.getByRole("button", { name: "+ Créneau PJ" }).click();
  await add(page, "City Guard (eldoria)");
  await add(page, "Frost Mage (frostholm)");
  const mage = cardOf(page, "Frost Mage (2)");
  await setCounter(mage, "Blessures", 4);
  await mage
    .getByRole("combobox", { name: "+ État" })
    .selectOption("staggered");
  await cardOf(page, "City Guard (1)")
    .getByRole("button", { name: "City Guard (1)", exact: true })
    .click();
  await page.mouse.move(0, 0);
  // Under CPU load Chromium rasterizes the NavBar world select's text slightly
  // differently (a stable ~228 px, also on main); not a layout or style change.
  await expect(page).toHaveScreenshot("combat-page-dark.png", {
    maxDiffPixels: 400,
  });
});
