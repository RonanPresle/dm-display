import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { withTempServer } from "./temp-server";

const KEEN = ["Keen", "Qualité", "soak"] as const;
const VICIOUS = ["Sanguinaire", "Qualité"] as const;
const STAGGERED = ["Sonné", "État"] as const;
const btn = (root: Page | Locator, name: string) =>
  root.getByRole("button", { name, exact: true });
const rulesDialog = (page: Page) =>
  page.getByRole("dialog", { name: "Règles" });

/** Selects City Guard; its sheet is the PNJ Page's right panel. */
async function expandCityGuard(page: Page) {
  await page.getByRole("tab", { name: "PNJ" }).click();
  const panel = page.getByRole("tabpanel", { name: "PNJ" });
  await btn(
    panel.locator("article", { hasText: "City Guard" }),
    "City Guard",
  ).click();
  return panel.getByRole("complementary", { name: "Fiche du PNJ" });
}

async function checkPopup(
  page: Page,
  trigger: Locator,
  [name, badge, strong]: readonly [string, string, string?],
  dismiss?: () => Promise<void>,
) {
  await trigger.hover();
  const dialog = page.getByRole("dialog", { name });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(name);
  await expect(dialog).toContainText(badge);
  if (strong) await expect(dialog.locator("strong")).toHaveText(strong);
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
  await page.getByRole("button", { name: /^Avertissements/ }).click();
  const warnings = page.getByRole("dialog", { name: "Avertissements" });
  await expect(warnings).toContainText("worlds/eldoria/npcs/city-guard.json");
  await expect(warnings).toContainText("states:missing");
  await expect(warnings).not.toContainText("critical-injuries.json");
  await page.getByRole("button", { name: "Fermer les avertissements" }).click();
  await expect(warnings).toBeHidden();

  const guard = await expandCityGuard(page);
  const equip = guard.getByRole("region", { name: "Équipement" });
  await expect(equip).toContainText("Signal horn (Missing State)");
  await expect(equip).not.toContainText("[[");
  await expect(equip.getByRole("button")).toHaveCount(0);
  const esc = () => page.keyboard.press("Escape");
  const close = () =>
    page.getByRole("button", { name: "Fermer la règle" }).click();
  await checkPopup(page, btn(guard, "Keen 2"), KEEN, esc);
  await checkPopup(page, btn(guard, "Sanguinaire 1"), VICIOUS, esc);
  await checkPopup(page, btn(guard, "Sonné"), STAGGERED, close);
});

test("triggers rule hover popup in Combat stats viewer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: /^Combat/ }).click();
  const combat = page.getByRole("tabpanel", { name: "Combat" });
  await combat.getByLabel("PNJ à ajouter").selectOption("City Guard (eldoria)");
  await btn(combat, "Ajouter").click();
  await btn(page, "City Guard (1)").click();
  const stats = page.getByRole("complementary", {
    name: "Fiche du combattant",
  });
  await checkPopup(page, btn(stats, "Keen 2"), KEEN);
});

test("filters, searches, and closes Rules drawer cleanly", async ({ page }) => {
  await page.goto("/");
  const scenarioTab = page.getByRole("tab", { name: "Scénario" });
  await scenarioTab.click();
  const rulesBtn = btn(page, "Règles");
  await rulesBtn.click();
  const drawer = rulesDialog(page);
  const cards = drawer.locator("article");
  const chip = (name: string) => drawer.getByRole("radio", { name });
  await expect(btn(drawer, "Critical Injuries")).toHaveCount(0);
  await expect(drawer.getByRole("radio")).toHaveCount(4);
  await expect(drawer.getByText("Tout", { exact: true })).toHaveCount(0);
  await expect(chip("États")).toBeChecked();
  await expect(cards).toHaveCount(4);
  await expect(drawer).toContainText("Sonné");
  await expect(drawer).not.toContainText("Keen");
  await drawer.getByText("Qualités", { exact: true }).click();
  await expect(chip("Qualités")).toBeChecked();
  await expect(cards).toHaveCount(29);
  await expect(drawer).toContainText("Keen");
  await expect(drawer).not.toContainText("Sonné");
  const search = drawer.getByLabel("Rechercher des règles");
  await search.fill("Vicious");
  await expect(cards).toHaveCount(1);
  await expect(drawer).toContainText("Sanguinaire");
  // The search stays in the selected block.
  await search.fill("setback");
  await expect(cards).toHaveCount(3);
  await drawer.getByText("États", { exact: true }).click();
  await expect(cards).toHaveCount(1);
  await expect(drawer).toContainText("Désorienté");
  await btn(drawer, "Effacer").first().click();
  await expect(search).toHaveValue("");
  await expect(cards).toHaveCount(4);
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(scenarioTab).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Scénario" })).toBeVisible();
  await expect(rulesBtn).toBeFocused();
});

test("finds a rule by its name in the other Language", async ({ page }) => {
  await page.goto("/");
  await btn(page, "Règles").click();
  const fr = rulesDialog(page);
  await fr.getByLabel("Rechercher des règles").fill("staggered");
  await expect(fr.locator("article")).toHaveCount(1);
  await expect(fr.getByRole("heading", { level: 3 })).toHaveText("Sonné");
  await page.keyboard.press("Escape");

  await page.keyboard.press("l");
  await btn(page, "Rules").click();
  const en = page.getByRole("dialog", { name: "Rules" });
  await en.getByLabel("Search rules").fill("sonné");
  await expect(en.locator("article")).toHaveCount(1);
  await expect(en.getByRole("heading", { level: 3 })).toHaveText("Staggered");
});

test("reloads edited rule on Refresh in popup and drawer", async ({ page }) => {
  await withTempServer(page, "dm-display-rules-e2e-", async (tempDir) => {
    await page.goto("/");
    const guard = await expandCityGuard(page);
    const qPath = join(tempDir, "common/rules/qualities.json");
    const raw = await readFile(qPath, "utf8");
    await writeFile(qPath, raw.replace("**soak**", "**armor**"));
    await btn(page, "Actualiser").click();
    const armor = ["Keen", "Qualité", "armor"] as const;
    const popup = await checkPopup(page, btn(guard, "Keen 2"), armor);
    await expect(popup).toContainText("Ignores armor equal to rating.");
    await page.keyboard.press("Escape");
    await btn(page, "Règles").click();
    await rulesDialog(page).getByText("Qualités", { exact: true }).click();
    const card = rulesDialog(page).locator("article", { hasText: "Keen" });
    await expect(card).toContainText("Ignores armor equal to rating.");
    await expect(card.locator("strong")).toHaveText("armor");
  });
});

test("Rules drawer reopens on the last chip used, across reloads", async ({
  page,
}) => {
  await page.goto("/");
  await btn(page, "Règles").click();
  const drawer = rulesDialog(page);
  await expect(drawer.getByRole("radio", { name: "États" })).toBeChecked();
  await drawer.getByText("Qualités", { exact: true }).click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("r");
  await expect(drawer.getByRole("radio", { name: "Qualités" })).toBeChecked();
  await page.reload();
  await btn(page, "Règles").click();
  await expect(drawer.getByRole("radio", { name: "Qualités" })).toBeChecked();
  await expect(drawer.locator("article")).toHaveCount(29);
});

test("Critical injuries block: whole table, +10 per critical, Condition popover, search", async ({
  page,
}) => {
  await page.goto("/");
  await btn(page, "Règles").click();
  const drawer = rulesDialog(page);
  await drawer.getByText("Blessures critiques", { exact: true }).click();
  const table = drawer.getByRole("table", {
    name: "Table des blessures critiques",
  });
  await expect(table).toContainText("Petite entaille");
  await expect(table).toContainText("151+");
  // Roll 21 lands on "Déséquilibre" (21-25); one critical suffered shifts it to "Étourdissement" (31-35).
  await drawer.getByRole("textbox", { name: "Jet d100" }).fill("21");
  await expect(table.locator("tr[aria-current]")).toContainText("Déséquilibre");
  await btn(drawer, "Une critique de plus").click();
  await expect(table.locator("tr[aria-current]")).toContainText(
    "Étourdissement",
  );
  // A Condition named in a row opens its popover.
  const trigger = btn(table, "sonnée").first();
  await trigger.hover();
  await expect(page.getByRole("dialog", { name: "Sonné" })).toBeVisible();
  await page.mouse.move(0, 0);
  // Search matches name and description, not roll ranges.
  const search = drawer.getByLabel("Rechercher des règles");
  await search.fill("151");
  await expect(table).toHaveCount(0);
  await search.fill("crâne");
  await expect(table.locator("tbody tr")).toHaveCount(1);
});

/** Custom states for the popover chains: `prone` cites `shaken`, which cites `dazed`. */
async function writeChainStates(tempDir: string, prone: string) {
  const entry = (id: string, name: string, description: string) => ({
    id,
    name,
    description,
  });
  await writeFile(
    join(tempDir, "common/rules/states.json"),
    JSON.stringify({
      entries: [
        entry("prone", "À terre", prone),
        entry("shaken", "Secoué", "Voir [[states:dazed|Étourdi]]."),
        entry("dazed", "Étourdi", "Est étourdi."),
      ],
    }),
  );
  const npc = join(tempDir, "worlds/eldoria/npcs/city-guard.json");
  const raw = await readFile(npc, "utf8");
  await writeFile(npc, raw.replace("[[states:staggered]]", "[[states:prone]]"));
}

test("nests popovers, replaces siblings and closes children with the cross", async ({
  page,
}) => {
  await withTempServer(page, "dm-display-popovers-e2e-", async (tempDir) => {
    await writeChainStates(
      tempDir,
      "Voir [[states:shaken|Secoué]] et [[states:prone|À terre]].",
    );
    await page.goto("/");
    await btn(page, "Actualiser").click();
    const guard = await expandCityGuard(page);
    await btn(guard, "À terre").hover();
    const top = page.getByRole("dialog", { name: "À terre" }).first();
    await btn(top, "Secoué").hover();
    const shaken = page.getByRole("dialog", { name: "Secoué" });
    await btn(shaken, "Étourdi").hover();
    await expect(page.getByRole("dialog", { name: "Étourdi" })).toBeVisible();

    // The same entry reappears deeper, and a sibling replaces its sibling.
    await btn(top, "À terre").hover();
    await expect(page.getByRole("dialog", { name: "À terre" })).toHaveCount(2);
    await expect(shaken).toBeHidden();

    // The cross closes a popover with its children.
    await btn(top, "Secoué").hover();
    await expect(shaken).toBeVisible();
    await shaken.getByRole("button", { name: "Fermer la règle" }).click();
    await expect(shaken).toBeHidden();
    await expect(top).toBeVisible();

    // Leaving the whole chain closes everything after a short delay.
    await page.mouse.move(0, 0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

test("a click pins the chain, an outside click keeps it, a second click closes it", async ({
  page,
}) => {
  await withTempServer(page, "dm-display-pin-e2e-", async (tempDir) => {
    await writeChainStates(tempDir, "Voir [[states:shaken|Secoué]].");
    await page.goto("/");
    await btn(page, "Actualiser").click();
    const guard = await expandCityGuard(page);
    const prone = btn(guard, "À terre");
    await prone.hover();
    const top = page.getByRole("dialog", { name: "À terre" });
    const child = btn(top, "Secoué");
    await child.hover();
    const shaken = page.getByRole("dialog", { name: "Secoué" });
    await child.click();
    await expect(shaken).toHaveAttribute("data-pinned", "true");
    await expect(top).toHaveAttribute("data-pinned", "true");

    // An outside click keeps pinned popovers.
    await page.mouse.click(0, 0);
    await expect(shaken).toBeVisible();
    await expect(top).toBeVisible();

    // Clicking a pinned reference closes it and its children.
    await prone.click();
    await expect(top).toBeHidden();
    await expect(shaken).toBeHidden();
  });
});

test("Ouvrir dans les règles opens the drawer on the entry, highlighted", async ({
  page,
}) => {
  await page.goto("/");
  const guard = await expandCityGuard(page);
  await btn(guard, "Keen 2").hover();
  await page.getByRole("button", { name: "Ouvrir dans les règles" }).click();
  await expect(page.getByRole("dialog", { name: "Keen" })).toHaveCount(0);
  const drawer = rulesDialog(page);
  await expect(drawer.getByRole("radio", { name: "Qualités" })).toBeChecked();
  const search = drawer.getByLabel("Rechercher des règles");
  await expect(search).toHaveValue("Keen");
  const card = drawer.locator("article", { hasText: "Keen" });
  await expect(card).toHaveAttribute("data-highlighted", "true");
  await search.fill("Kee");
  await expect(card).not.toHaveAttribute("data-highlighted", "true");
});

test("closing the Rules drawer or switching Page closes pinned popovers", async ({
  page,
}) => {
  await page.goto("/");
  const guard = await expandCityGuard(page);
  const popup = page.getByRole("dialog", { name: "Sonné" });
  const rules = rulesDialog(page);

  // Closing the drawer closes a pinned popover.
  await btn(guard, "Sonné").click();
  await btn(page, "Règles").click();
  await expect(popup).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(rules).toBeHidden();
  await expect(popup).toBeHidden();

  // A Page switch closes a pinned popover.
  await btn(guard, "Sonné").click();
  await expect(popup).toBeVisible();
  await page.getByRole("tab", { name: /^Combat/ }).click();
  await expect(popup).toBeHidden();
});

test("Skills chip lists Skills and finds them in both Languages", async ({
  page,
}) => {
  await page.goto("/");
  await btn(page, "Règles").click();
  const drawer = rulesDialog(page);
  await drawer.getByText("Compétences", { exact: true }).click();
  await expect(
    drawer.getByRole("radio", { name: "Compétences" }),
  ).toBeChecked();
  const search = drawer.getByLabel("Rechercher des règles");
  await search.fill("Melee (Light)");
  const card = drawer.locator("article", {
    hasText: "Corps à corps (armes légères)",
  });
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Compétence");
  await expect(card).toContainText("Vigueur");
  await expect(card).toContainText("Livre de base");
  await search.fill("sang-froid");
  await expect(drawer.getByRole("heading", { level: 3 })).toHaveCount(1);
  await expect(drawer.getByRole("heading", { level: 3 })).toContainText(
    "Sang-froid",
  );
});

test("Skill cards start folded and unfold from their header", async ({
  page,
}) => {
  await page.goto("/");
  await btn(page, "Règles").click();
  const drawer = rulesDialog(page);
  await drawer.getByText("Compétences", { exact: true }).click();
  const toggle = (root: Page | Locator) =>
    root.getByRole("button", { name: /^Corps à corps \(armes légères\)/ });
  const header = toggle(drawer);
  const card = drawer.locator("article", { has: toggle(page) });
  await expect(header).toHaveAttribute("aria-expanded", "false");
  await expect(card).toContainText("Vigueur");
  await expect(card).not.toContainText("arme à une main");
  await header.click();
  await expect(header).toHaveAttribute("aria-expanded", "true");
  await expect(card).toContainText("arme à une main");
  await header.press("Enter");
  await expect(card).not.toContainText("arme à une main");
  await header.press("Space");
  await expect(card).toContainText("arme à une main");
});

test("a Skill popover from an NPC sheet opens the Skill in the drawer", async ({
  page,
}) => {
  await page.goto("/");
  const guard = await expandCityGuard(page);
  await btn(guard, "Corps à corps (armes légères) 2").hover();
  const popover = page.getByRole("dialog", {
    name: "Corps à corps (armes légères)",
  });
  await expect(popover).toContainText("Vigueur");
  await expect(popover).toContainText("Livre de base");
  await expect(popover).toContainText("arme à une main");
  await page.getByRole("button", { name: "Ouvrir dans les règles" }).click();
  const drawer = rulesDialog(page);
  await expect(
    drawer.getByRole("radio", { name: "Compétences" }),
  ).toBeChecked();
  await expect(
    drawer.locator("article[data-highlighted='true']"),
  ).toContainText("Corps à corps (armes légères)");
});

test("an Official State card and popover show their book, in the screen Language", async ({
  page,
}) => {
  await page.goto("/");
  const guard = await expandCityGuard(page);
  await btn(guard, "Sonné").hover();
  await expect(page.getByRole("dialog", { name: "Sonné" })).toContainText(
    "Livre de base",
  );
  await page.mouse.move(0, 0);
  await btn(page, "Règles").click();
  const fr = rulesDialog(page);
  await expect(fr.locator("article", { hasText: "Sonné" })).toContainText(
    "Livre de base",
  );
  await page.keyboard.press("Escape");

  await page.keyboard.press("l");
  await btn(page, "Rules").click();
  const en = page.getByRole("dialog", { name: "Rules" });
  await expect(en.locator("article", { hasText: "Staggered" })).toContainText(
    "Core Rulebook",
  );
});

test("a Custom quality card and popover show the Custom badge, in the screen Language", async ({
  page,
}) => {
  await page.goto("/");
  const guard = await expandCityGuard(page);
  await btn(guard, "Keen 2").hover();
  const popover = page.getByRole("dialog", { name: "Keen" });
  await expect(popover).toContainText("Maison");
  await expect(popover).not.toContainText("Livre de base");
  await page.mouse.move(0, 0);
  await btn(page, "Règles").click();
  const fr = rulesDialog(page);
  await fr.getByText("Qualités", { exact: true }).click();
  const card = (root: Locator, name: string) =>
    root.locator("article", {
      has: page.getByRole("heading", { level: 3, name, exact: true }),
    });
  await expect(card(fr, "Keen")).toContainText("Maison");
  await expect(card(fr, "Sanguinaire")).not.toContainText("Maison");
  await page.keyboard.press("Escape");

  await page.keyboard.press("l");
  await btn(page, "Rules").click();
  const en = page.getByRole("dialog", { name: "Rules" });
  await expect(card(en, "Keen")).toContainText("Homebrew");
  await expect(card(en, "Keen")).not.toContainText("Core Rulebook");
});
