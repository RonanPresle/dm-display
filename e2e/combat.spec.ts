import { expect, test, type Page } from "@playwright/test";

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
  for (const title of ["City Guard #1", "City Guard #2", "City Guard #3"]) {
    await expect(combatantCard(page, title)).toBeVisible();
  }

  await page.getByRole("tab", { name: "PNJ" }).click();
  const mage = page
    .getByRole("tabpanel", { name: "PNJ" })
    .locator("article", { hasText: "Frost Mage" });
  await mage.getByRole("button", { name: "Add to combat" }).click();
  await expect(mage).toContainText("Added 1");
  await expect(combatTab(page)).toHaveAccessibleName("Combat 4");

  await combatTab(page).click();
  await expect(panel).toContainText("4 combattants");
  await expect(
    panel.getByRole("list", { name: "Combattants" }).getByRole("listitem"),
  ).toHaveCount(4);
  await expect(combatantCard(page, "Frost Mage #1")).toBeVisible();
});

test("tracks wounds, strain, incapacitation, and token colors", async ({
  page,
}) => {
  await page.goto("/");
  await combatTab(page).click();
  await addViaPicker(page, "City Guard (eldoria)");
  await addViaPicker(page, "Frost Mage (frostholm)");

  const guard = combatantCard(page, "City Guard #1");
  const mage = combatantCard(page, "Frost Mage #1");
  await expect(guard.getByLabel("Strain", { exact: true })).toHaveCount(0);
  await expect(mage.getByLabel("Strain", { exact: true })).toBeVisible();
  await expect(mage).toContainText("/ 16");

  const guardWounds = guard.getByLabel("Wounds", { exact: true });
  await guard.getByRole("button", { name: "Increase Wounds" }).click();
  await guard.getByRole("button", { name: "Increase Wounds" }).click();
  await expect(guardWounds).toHaveValue("2");
  await guard.getByRole("button", { name: "Decrease Wounds" }).click();
  await expect(guardWounds).toHaveValue("1");

  await guardWounds.fill("12");
  await expect(guard).toHaveAttribute("data-incapacitated", "false");
  await guard.getByRole("button", { name: "Increase Wounds" }).click();
  await expect(guard).toHaveAttribute("data-incapacitated", "true");
  await expect(guard.getByText("Incapacitated")).toBeVisible();
  await guard.getByRole("button", { name: "Decrease Wounds" }).click();
  await expect(guard).toHaveAttribute("data-incapacitated", "false");
  await expect(guard.getByText("Incapacitated")).toBeHidden();

  const mageStrain = mage.getByLabel("Strain", { exact: true });
  await mageStrain.fill("16");
  await mage.getByRole("button", { name: "Increase Strain" }).click();
  await expect(mageStrain).toHaveValue("17");
  await expect(mage).toHaveAttribute("data-incapacitated", "true");
  await mage.getByRole("button", { name: "Decrease Strain" }).click();
  await expect(mage).toHaveAttribute("data-incapacitated", "false");

  await guard.getByRole("button", { name: "Red", exact: true }).click();
  await mage.getByRole("button", { name: "Sky", exact: true }).click();
  await expect(guard).toHaveAttribute("data-color", "red");
  await expect(mage).toHaveAttribute("data-color", "sky");
});

test("views combatant stats panel and zooms portrait modal", async ({
  page,
}) => {
  await page.goto("/");
  await combatTab(page).click();
  await addViaPicker(page, "City Guard (eldoria)");
  await addViaPicker(page, "Frost Mage (frostholm)");

  const guardBtn = combatantCard(page, "City Guard #1").getByRole("button", {
    name: "City Guard #1",
    exact: true,
  });
  await guardBtn.click();

  const stats = page.getByRole("complementary", {
    name: "Combatant stats",
  });
  await expect(stats).toBeVisible();
  await expect(stats.getByLabel("Characteristics")).toContainText("Brawn");
  await expect(stats.getByRole("definition").first()).toHaveText("3");
  for (const [name, text] of [
    ["Abilities", "Shield Wall"],
    ["Weapons", "Shortsword"],
    ["DM Notes", "Watches the eastern gate."],
  ]) {
    await expect(stats.getByRole("region", { name })).toContainText(text);
  }

  await combatantCard(page, "Frost Mage #1")
    .getByRole("button", { name: "Frost Mage #1", exact: true })
    .click();
  await expect(stats).toContainText("Frost Mage #1");
  await expect(stats.getByRole("region", { name: "Abilities" })).toContainText(
    "Frostbite Aura",
  );

  await guardBtn.click();
  await stats
    .getByRole("button", { name: "Zoom portrait of City Guard" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Portrait preview" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("backdrop-filter", /blur\(/);
  await expect(dialog.locator("*")).toHaveCount(1);
  await expect(dialog).toHaveText("");
  await expect(
    dialog.getByRole("img", { name: "NPC portrait" }),
  ).toHaveAttribute("src", GUARD_PORTRAIT);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await stats.getByRole("button", { name: "Close stats" }).click();
  await expect(stats).toBeHidden();
});

test("persists combat state across browser reload", async ({ page }) => {
  await page.goto("/");
  await combatTab(page).click();
  await addViaPicker(page, "City Guard (eldoria)");
  await addViaPicker(page, "Frost Mage (frostholm)");

  const guard = combatantCard(page, "City Guard #1");
  const mage = combatantCard(page, "Frost Mage #1");
  await guard.getByLabel("Wounds", { exact: true }).fill("13");
  await guard.getByRole("button", { name: "Red", exact: true }).click();
  await mage.getByLabel("Wounds", { exact: true }).fill("4");
  await mage.getByLabel("Strain", { exact: true }).fill("7");
  await mage.getByRole("button", { name: "Sky", exact: true }).click();

  await page.reload();
  await expect(combatTab(page)).toHaveAccessibleName("Combat 2");
  await combatTab(page).click();

  await expect(guard.getByLabel("Wounds", { exact: true })).toHaveValue("13");
  await expect(guard).toHaveAttribute("data-incapacitated", "true");
  await expect(guard).toHaveAttribute("data-color", "red");
  await expect(mage.getByLabel("Wounds", { exact: true })).toHaveValue("4");
  await expect(mage.getByLabel("Strain", { exact: true })).toHaveValue("7");
  await expect(mage).toHaveAttribute("data-incapacitated", "false");
  await expect(mage).toHaveAttribute("data-color", "sky");
});

test("removes combatants individually and clears the fight", async ({
  page,
}) => {
  await page.goto("/");
  await combatTab(page).click();
  const panel = combatPanel(page);
  await addViaPicker(page, "City Guard (eldoria)", 2);
  await addViaPicker(page, "Frost Mage (frostholm)");

  await panel.getByRole("button", { name: "Remove City Guard #1" }).click();
  await expect(combatantCard(page, "City Guard #1")).toHaveCount(0);
  await expect(combatTab(page)).toHaveAccessibleName("Combat 2");

  await panel.getByRole("button", { name: "Vider le combat" }).click();
  await panel.getByRole("button", { name: "Annuler" }).click();
  await expect(combatantCard(page, "City Guard #2")).toBeVisible();
  await expect(combatantCard(page, "Frost Mage #1")).toBeVisible();

  await panel.getByRole("button", { name: "Vider le combat" }).click();
  await panel.getByRole("button", { name: "Confirmer" }).click();
  await expect(panel).toContainText("Aucun combattant pour l’instant.");
  await expect(combatTab(page)).toHaveAccessibleName("Combat");
});
