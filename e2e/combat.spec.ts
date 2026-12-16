import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const GUARD_PORTRAIT = "/api/worlds/eldoria/images/pnj/city-guard.png";
const combatTab = (page: Page) => page.getByRole("tab", { name: /^Combat/ });
const combatPanel = (page: Page) =>
  page.getByRole("tabpanel", { name: "Combat" });
const combatantCard = (page: Page, title: string) =>
  combatPanel(page)
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });

async function addViaPicker(page: Page, optionLabel: string, qty = 1) {
  const form = combatPanel(page).getByRole("form", {
    name: "Ajouter des adversaires",
  });
  await form.getByLabel("PNJ à ajouter").selectOption({ label: optionLabel });
  await form.getByLabel("Quantité").fill(String(qty));
  await form.getByRole("button", { name: "Ajouter", exact: true }).click();
}

test("adds combatants from Combat picker and NPC cards", async ({ page }) => {
  await page.goto("/");
  await combatTab(page).click();
  const panel = combatPanel(page);

  await addViaPicker(page, "City Guard (eldoria)", 3);
  await expect(combatTab(page)).toHaveAccessibleName("Combat 3");
  await expect(panel).toContainText("3 combattants");
  for (const title of ["City Guard (1)", "City Guard (2)", "City Guard (3)"]) {
    await expect(combatantCard(page, title)).toBeVisible();
  }

  await page.getByRole("tab", { name: "PNJ" }).click();
  const mage = page
    .getByRole("tabpanel", { name: "PNJ" })
    .locator("article", { hasText: "Frost Mage" });
  await mage.getByRole("button", { name: "Au combat" }).click();
  await expect(mage).toContainText("Ajouté au combat ×1");
  await expect(combatTab(page)).toHaveAccessibleName("Combat 4");

  await combatTab(page).click();
  await expect(panel).toContainText("4 combattants");
  await expect(
    panel.getByRole("list", { name: "Combattants" }).getByRole("article"),
  ).toHaveCount(4);
  await expect(combatantCard(page, "Frost Mage (4)")).toBeVisible();
});

async function setCounter(card: Locator, name: string, value: number) {
  await card.getByRole("button", { name, exact: true }).click();
  const field = card.getByRole("spinbutton", { name, exact: true });
  await field.fill(String(value));
  await field.press("Enter");
}

test("tracks wounds, strain, incapacitation, and token colors", async ({
  page,
}) => {
  await page.goto("/");
  await combatTab(page).click();
  await addViaPicker(page, "City Guard (eldoria)");
  await addViaPicker(page, "Frost Mage (frostholm)");

  const guard = combatantCard(page, "City Guard (1)");
  const mage = combatantCard(page, "Frost Mage (2)");
  await expect(
    guard.getByRole("button", { name: "Stress", exact: true }),
  ).toHaveCount(0);
  await expect(
    mage.getByRole("button", { name: "Stress", exact: true }),
  ).toBeVisible();
  await expect(mage).toContainText("/ 16");

  const guardWounds = guard.getByRole("button", {
    name: "Blessures",
    exact: true,
  });
  await guard.getByRole("button", { name: "Augmenter les blessures" }).click();
  await guard.getByRole("button", { name: "Augmenter les blessures" }).click();
  await expect(guardWounds).toHaveText("2");
  await guard.getByRole("button", { name: "Diminuer les blessures" }).click();
  await expect(guardWounds).toHaveText("1");

  await setCounter(guard, "Blessures", 12);
  await expect(guard).toHaveAttribute("data-incapacitated", "false");
  await guard.getByRole("button", { name: "Augmenter les blessures" }).click();
  await expect(guard).toHaveAttribute("data-incapacitated", "true");
  await expect(guard.getByText("Hors de combat")).toBeVisible();
  await guard.getByRole("button", { name: "Diminuer les blessures" }).click();
  await expect(guard).toHaveAttribute("data-incapacitated", "false");
  await expect(guard.getByText("Hors de combat")).toBeHidden();

  const mageStrain = mage.getByRole("button", { name: "Stress", exact: true });
  await setCounter(mage, "Stress", 16);
  await mage.getByRole("button", { name: "Augmenter le stress" }).click();
  await expect(mageStrain).toHaveText("17");
  await expect(mage).toHaveAttribute("data-incapacitated", "true");
  await mage.getByRole("button", { name: "Diminuer le stress" }).click();
  await expect(mage).toHaveAttribute("data-incapacitated", "false");

  await guard
    .getByRole("button", { name: "Jeton 1 : choisir la couleur" })
    .click();
  await guard.getByRole("button", { name: "Orange", exact: true }).click();
  await mage
    .getByRole("button", { name: "Jeton 2 : choisir la couleur" })
    .click();
  await mage.getByRole("button", { name: "Bleu", exact: true }).click();
  await expect(guard).toHaveAttribute("data-color", "orange");
  await expect(mage).toHaveAttribute("data-color", "blue");
});

test("views combatant stats panel and zooms portrait modal", async ({
  page,
}) => {
  await page.goto("/");
  await combatTab(page).click();
  await addViaPicker(page, "City Guard (eldoria)");
  await addViaPicker(page, "Frost Mage (frostholm)");

  const guardBtn = combatantCard(page, "City Guard (1)").getByRole("button", {
    name: "City Guard (1)",
    exact: true,
  });
  await guardBtn.click();

  const stats = page.getByRole("complementary", {
    name: "Fiche du combattant",
  });
  await expect(stats).toBeVisible();
  await expect(stats.getByLabel("Caractéristiques")).toContainText("Vigueur");
  await expect(stats.getByRole("definition").first()).toHaveText("3");
  for (const [name, text] of [
    ["Capacités", "Shield Wall"],
    ["Armes", "Shortsword"],
    ["Notes du MJ", "Watches the eastern gate."],
  ]) {
    await expect(stats.getByRole("region", { name })).toContainText(text);
  }

  await combatantCard(page, "Frost Mage (2)")
    .getByRole("button", { name: "Frost Mage (2)", exact: true })
    .click();
  await expect(stats).toContainText("Frost Mage (2)");
  await expect(stats.getByRole("region", { name: "Capacités" })).toContainText(
    "Frostbite Aura",
  );

  await guardBtn.click();
  await stats
    .getByRole("button", { name: "Agrandir le portrait de City Guard" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Aperçu du portrait" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("backdrop-filter", /blur\(/);
  await expect(dialog.locator("*")).toHaveCount(1);
  await expect(dialog).toHaveText("");
  await expect(
    dialog.getByRole("img", { name: "Portrait du PNJ" }),
  ).toHaveAttribute("src", GUARD_PORTRAIT);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await stats.getByRole("button", { name: "Fermer la fiche" }).click();
  await expect(stats).toBeHidden();
});

test("persists combat state across browser reload", async ({ page }) => {
  await page.goto("/");
  await combatTab(page).click();
  await addViaPicker(page, "City Guard (eldoria)");
  await addViaPicker(page, "Frost Mage (frostholm)");

  const guard = combatantCard(page, "City Guard (1)");
  const mage = combatantCard(page, "Frost Mage (2)");
  await setCounter(guard, "Blessures", 13);
  await guard
    .getByRole("button", { name: "Jeton 1 : choisir la couleur" })
    .click();
  await guard.getByRole("button", { name: "Orange", exact: true }).click();
  await setCounter(mage, "Blessures", 4);
  await setCounter(mage, "Stress", 7);
  await mage
    .getByRole("button", { name: "Jeton 2 : choisir la couleur" })
    .click();
  await mage.getByRole("button", { name: "Bleu", exact: true }).click();

  await page.reload();
  await expect(combatTab(page)).toHaveAccessibleName("Combat 2");
  await combatTab(page).click();

  await expect(
    guard.getByRole("button", { name: "Blessures", exact: true }),
  ).toHaveText("13");
  await expect(guard).toHaveAttribute("data-incapacitated", "true");
  await expect(guard).toHaveAttribute("data-color", "orange");
  await expect(
    mage.getByRole("button", { name: "Blessures", exact: true }),
  ).toHaveText("4");
  await expect(
    mage.getByRole("button", { name: "Stress", exact: true }),
  ).toHaveText("7");
  await expect(mage).toHaveAttribute("data-incapacitated", "false");
  await expect(mage).toHaveAttribute("data-color", "blue");
});

test("removes combatants individually and clears the fight", async ({
  page,
}) => {
  await page.goto("/");
  await combatTab(page).click();
  const panel = combatPanel(page);
  await addViaPicker(page, "City Guard (eldoria)", 2);
  await addViaPicker(page, "Frost Mage (frostholm)");

  await panel.getByRole("button", { name: "Retirer City Guard (1)" }).click();
  await expect(combatantCard(page, "City Guard (1)")).toHaveCount(0);
  await expect(combatTab(page)).toHaveAccessibleName("Combat 2");

  await panel.getByRole("button", { name: "Vider le combat" }).click();
  await panel.getByRole("button", { name: "Annuler" }).click();
  await expect(combatantCard(page, "City Guard (2)")).toBeVisible();
  await expect(combatantCard(page, "Frost Mage (3)")).toBeVisible();

  await panel.getByRole("button", { name: "Vider le combat" }).click();
  await panel.getByRole("button", { name: "Confirmer" }).click();
  await expect(panel).toContainText("Aucun combattant pour l’instant.");
  await expect(combatTab(page)).toHaveAccessibleName("Combat");
});

test("keeps the selected sheet over a reload and opens it in PNJ", async ({
  page,
}) => {
  await page.goto("/");
  await combatTab(page).click();
  await addViaPicker(page, "City Guard (eldoria)");
  await addViaPicker(page, "Frost Mage (frostholm)");
  await combatantCard(page, "Frost Mage (2)")
    .getByRole("button", { name: "Frost Mage (2)", exact: true })
    .click();
  const sheet = () =>
    page.getByRole("complementary", { name: "Fiche du combattant" });
  await expect(sheet()).toContainText("Frost Mage (2)");

  await page.reload();
  await combatTab(page).click();
  await expect(sheet()).toContainText("Frost Mage (2)");

  await sheet().getByRole("button", { name: "Ouvrir dans PNJ" }).click();
  await expect(page.getByRole("tab", { name: "PNJ" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  // The card and the sheet header: the NPC is selected, not just listed.
  await expect(
    page.getByRole("tabpanel", { name: "PNJ" }).getByRole("heading", {
      name: "Frost Mage",
    }),
  ).toHaveCount(2);

  await combatTab(page).click();
  await combatantCard(page, "Frost Mage (2)")
    .getByRole("button", { name: "Retirer Frost Mage (2)" })
    .click();
  await expect(sheet()).toHaveCount(0);
});

test("runs the turn order: slots, Suivant, Rounds and reload", async ({
  page,
}) => {
  await page.goto("/");
  await combatTab(page).click();
  const panel = combatPanel(page);
  const slots = panel.getByRole("list", { name: "Créneaux d’initiative" });
  await expect(panel).toContainText("Au tour de —");
  await panel.getByRole("button", { name: "Suivant" }).click();
  await expect(panel.getByRole("heading", { name: "Round 1" })).toBeVisible();

  await panel.getByRole("button", { name: "+ Créneau PJ" }).click();
  await addViaPicker(page, "City Guard (eldoria)", 2);
  await expect(slots.getByRole("listitem")).toHaveCount(3);
  await expect(panel).toContainText("Au tour de PJ");

  await panel.getByRole("button", { name: "Créneau 2 : passer à PJ" }).click();
  await panel.getByRole("button", { name: "Retirer le créneau 3" }).click();
  await expect(slots.getByRole("listitem")).toHaveCount(2);

  await panel.getByRole("button", { name: "Suivant" }).click();
  await expect(panel).toContainText("Au tour de PJ");
  await panel.getByRole("button", { name: "Suivant" }).click();
  await expect(panel.getByRole("heading", { name: "Round 2" })).toBeVisible();

  await page.reload();
  await combatTab(page).click();
  await expect(panel.getByRole("heading", { name: "Round 2" })).toBeVisible();
  await expect(slots.getByRole("listitem")).toHaveCount(2);

  await panel.getByRole("button", { name: "Réinitialiser" }).click();
  await expect(panel.getByRole("heading", { name: "Round 1" })).toBeVisible();
  await expect(slots.getByRole("listitem")).toHaveCount(2);

  await panel.getByRole("button", { name: "Vider le combat" }).click();
  await panel.getByRole("button", { name: "Confirmer" }).click();
  await expect(slots.getByRole("listitem")).toHaveCount(0);
});

test("adds, opens and removes a Condition, and keeps it over a reload", async ({
  page,
}) => {
  await page.goto("/");
  await combatTab(page).click();
  await addViaPicker(page, "City Guard (eldoria)", 2);
  const first = combatantCard(page, "City Guard (1)");
  await first
    .getByRole("combobox", { name: "+ État" })
    .selectOption("staggered");
  await expect(
    first.getByRole("combobox", { name: "+ État" }).getByRole("option"),
  ).toHaveText(["+ État", "Disoriented", "À terre", "Immobilisé"]);
  await expect(
    combatantCard(page, "City Guard (2)").getByRole("button", {
      name: "Chancelant",
    }),
  ).toHaveCount(0);

  await page.reload();
  await combatTab(page).click();
  await first.getByRole("button", { name: "Chancelant", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Chancelant" })).toContainText(
    "actions",
  );
  await page.keyboard.press("Escape");
  await first
    .getByRole("button", { name: "Retirer l’état Chancelant" })
    .click();
  await expect(first.getByRole("button", { name: "Chancelant" })).toHaveCount(
    0,
  );
});

test("Tokens fill NPC slots: Joue, acted ✓ and undo", async ({ page }) => {
  await page.goto("/");
  await combatTab(page).click();
  const panel = combatPanel(page);
  await addViaPicker(page, "City Guard (eldoria)", 2);
  await expect(panel).toContainText("Au tour de PNJ · qui joue ?");

  await page.getByRole("button", { name: "Joue : City Guard (2)" }).click();
  const first = page.getByRole("article").filter({ hasText: "City Guard (2)" });
  await expect(first).toHaveAttribute("data-acted", "true");
  await expect(first.getByLabel("A joué")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Joue : City Guard (2)" }),
  ).toHaveCount(0);

  await panel
    .getByRole("button", { name: "Faire jouer City Guard (1)" })
    .click();
  await expect(
    panel.getByRole("button", { name: "Annuler City Guard (1) au créneau 2" }),
  ).toBeVisible();

  await panel
    .getByRole("button", { name: "Annuler City Guard (2) au créneau 1" })
    .click();
  await expect(first).toHaveAttribute("data-acted", "false");
  await expect(
    panel.getByRole("button", { name: "Faire jouer City Guard (2)" }),
  ).toBeVisible();
});

test("adds a Critical injury from a final total, then heals it", async ({
  page,
}) => {
  await page.goto("/");
  await combatTab(page).click();
  await addViaPicker(page, "City Guard (eldoria)");
  const card = combatantCard(page, "City Guard (1)");

  await card.getByRole("button", { name: "Critique" }).click();
  await card.getByRole("textbox", { name: /Total final/ }).fill("7");
  await expect(card).toContainText(
    "Total final, +10 par critique non soignée (0) inclus",
  );
  await card.getByRole("textbox", { name: /Total final/ }).press("Enter");

  await expect(page.getByRole("status")).toHaveText(
    "City Guard (1) : Slowed Down",
  );
  const list = card.getByRole("list", { name: "Blessures critiques" });
  await expect(list).toContainText("Slowed Down");
  await expect(list).toContainText("Facile");

  await page.reload();
  await combatTab(page).click();
  await expect(list).toContainText("Slowed Down");

  await card.getByRole("button", { name: "Soigner Slowed Down" }).click();
  await expect(list).toBeHidden();
});

test("makes one Minion group per add, with pooled wounds and standing ranks", async ({
  page,
}) => {
  await withTempServer(page, "dm-display-minions-e2e-", async (tempDir) => {
    const guard = join(tempDir, "worlds/eldoria/npcs/city-guard.json");
    const minion = {
      ...JSON.parse(await readFile(guard, "utf8")),
      name: "Skeleton Horde",
      type: "minion",
      woundThreshold: 5,
      skills: [{ id: "vigilance" }],
    };
    await writeFile(
      join(tempDir, "worlds/eldoria/npcs/skeleton-horde.json"),
      JSON.stringify(minion),
    );
    await page.goto("/");
    await combatTab(page).click();
    await addViaPicker(page, "Skeleton Horde (eldoria)", 3);
    await addViaPicker(page, "Skeleton Horde (eldoria)", 2);
    await expect(combatTab(page)).toHaveAccessibleName("Combat 2");

    const group = combatantCard(page, "Skeleton Horde (1)");
    await expect(group).toContainText("3/3 sbires");
    await expect(combatantCard(page, "Skeleton Horde (2)")).toContainText(
      "2/2 sbires",
    );
    await expect(group).toContainText("/ 15");

    await setCounter(group, "Blessures", 6);
    await expect(group).toContainText("2/3 sbires");
    await group
      .getByRole("button", { name: "Skeleton Horde (1)", exact: true })
      .click();
    const sheet = page.getByRole("complementary", {
      name: "Fiche du combattant",
    });
    await expect(
      sheet.getByRole("region", { name: "Compétences" }),
    ).toContainText(/\s1$/);

    await setCounter(group, "Blessures", 15);
    await expect(group).toHaveAttribute("data-incapacitated", "false");
    await setCounter(group, "Blessures", 16);
    await expect(group).toHaveAttribute("data-incapacitated", "true");
    await expect(group).toContainText("0/3 sbires");
  });
});

test("a Critical injury text opens its Condition as a rule popover", async ({
  page,
}) => {
  await page.goto("/");
  await combatTab(page).click();
  await addViaPicker(page, "City Guard (eldoria)");
  const card = combatantCard(page, "City Guard (1)");

  await card.getByRole("button", { name: "Critique" }).click();
  await card.getByRole("textbox", { name: /Total final/ }).fill("33");
  await card.getByRole("textbox", { name: /Total final/ }).press("Enter");

  const list = card.getByRole("list", { name: "Blessures critiques" });
  await list.getByRole("button", { name: "Chancelant" }).click();
  await expect(page.getByRole("dialog", { name: "Chancelant" })).toContainText(
    "actions",
  );
});

test("Critique drops one Minion and is due on a nemesis over its threshold", async ({
  page,
}) => {
  await withTempServer(page, "dm-display-crit-e2e-", async (tempDir) => {
    const dir = join(tempDir, "worlds/eldoria/npcs");
    const guard = JSON.parse(
      await readFile(join(dir, "city-guard.json"), "utf8"),
    );
    const write = (file: string, npc: object) =>
      writeFile(join(dir, file), JSON.stringify(npc));
    await write("skeleton-horde.json", {
      ...guard,
      name: "Skeleton Horde",
      type: "minion",
      woundThreshold: 5,
    });
    await write("dread-baron.json", {
      ...guard,
      name: "Dread Baron",
      type: "nemesis",
      woundThreshold: 6,
      strainThreshold: 6,
    });
    await page.goto("/");
    await combatTab(page).click();
    await addViaPicker(page, "Skeleton Horde (eldoria)", 3);
    await addViaPicker(page, "Dread Baron (eldoria)");

    const group = combatantCard(page, "Skeleton Horde (1)");
    await group.getByRole("button", { name: "Critique" }).click();
    await expect(page.getByRole("status")).toHaveText(
      "Skeleton Horde (1) : un sbire tombe",
    );
    await expect(group).toContainText("2/3 sbires");
    await expect(group.getByRole("textbox")).toHaveCount(0);

    const baron = combatantCard(page, "Dread Baron (2)");
    await setCounter(baron, "Blessures", 6);
    await expect(
      baron.getByRole("button", { name: "Critique due" }),
    ).toHaveCount(0);
    await setCounter(baron, "Blessures", 7);
    await baron.getByRole("button", { name: "Critique due" }).click();
    await baron.getByRole("textbox", { name: /Total final/ }).fill("7");
    await baron.getByRole("textbox", { name: /Total final/ }).press("Enter");
    await expect(
      baron.getByRole("button", { name: "Critique", exact: true }),
    ).toBeVisible();
  });
});
